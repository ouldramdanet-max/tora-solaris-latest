import mysql from "mysql2/promise";
import statements from "../../db/empty-schema.json";
import { dbFailure } from "./db-failure";

// Explicit opt-in for a new dedicated database only. Never migrate existing tables.
export async function initializeEmpty(url: string) {
  if (!/^mysql:\/\//i.test(url) || new URL(url).pathname.length < 2)
    throw Object.assign(new Error("Invalid database URL"), {code:"DB_URL_INVALID"});
  const connection = await mysql.createConnection(url);
  try {
    const [locks] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT GET_LOCK(CONCAT('tora:', SHA1(DATABASE())), 30) AS acquired");
    if (locks[0]?.acquired !== 1) throw new Error("Initialization lock unavailable");
    const [tables] = await connection.query<mysql.RowDataPacket[]>("SHOW TABLES");
    if (tables.length) return "SKIPPED_NONEMPTY";
    for (const statement of statements) {
      if (!/^CREATE (TABLE|INDEX) `nexus_/.test(statement)) throw new Error("Unexpected DDL");
      await connection.query(statement);
    }
    return "CREATED";
  } finally {
    await connection.end();
  }
}

export async function initializeIfRequested(url: string) {
  if (process.env.TORA_INIT_EMPTY_DB !== "1") return;
  try {
    console.info("TORA_INIT", await initializeEmpty(url));
  } catch (error) {
    console.error("TORA_INIT", dbFailure(error));
    throw new Error("Database initialization failed. Inspect the schema before retrying.");
  }
}

// Read metadata only. Never log user rows, the URL, or raw driver exceptions.
export async function checkAccountSchema(url: string) {
  if (process.env.TORA_CHECK_DB !== "1") return;
  let step = "CONNECT";
  try {
    if (!/^mysql:\/\//i.test(url)) {
      console.error("TORA_CHECK", "DB_URL_INVALID");
      return;
    }
    const connection = await mysql.createConnection(url);
    try {
      step = "COLUMNS";
      const [rows] = await connection.query<mysql.RowDataPacket[]>(
        "SELECT TABLE_NAME AS tbl, COLUMN_NAME AS col FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()");
      const found = new Set(rows.map(row => row.tbl + "." + row.col));
      const missing: string[] = [];
      for (const sql of statements) {
        const table = /^CREATE TABLE `(nexus_\w+)`/.exec(sql)?.[1];
        if (!table) continue;
        if (!rows.some(row => row.tbl === table)) {
          missing.push(table);
          continue;
        }
        for (const [,col] of sql.matchAll(/^\s*`(\w+)` /gm)) {
          if (!found.has(table + "." + col)) missing.push(table + "." + col);
        }
      }
      console.info("TORA_CHECK", missing.length ? "MISSING " + missing.join(", ") : "TABLES_AND_COLUMNS_PRESENT");
    } finally {
      await connection.end();
    }
  } catch (error) {
    const e = error as {code?:string, errno?:number}; console.error("TORA_CHECK", step, /^[A-Z_][A-Z_0-9]{1,60}$/.test(e?.code ?? "") ? e.code : "UNKNOWN", Number.isInteger(e?.errno) ? e.errno : 0);
  }
}
