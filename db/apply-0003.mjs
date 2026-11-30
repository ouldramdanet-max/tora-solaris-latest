import "dotenv/config";
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";

const sql = readFileSync("db/migrations/0003_rapid_gauntlet.sql", "utf8");
const statements = sql
  .split("--> statement-breakpoint")
  .map(s => s.trim())
  .filter(Boolean);

const conn = await mysql.createConnection(process.env.DATABASE_URL);
try {
  for (let i = 0; i < statements.length; i += 1) {
    const stmt = statements[i];
    const label = stmt.slice(0, 60).replace(/\s+/g, " ");
    try {
      await conn.query(stmt);
      console.log(`[${i + 1}/${statements.length}] OK: ${label}`);
    } catch (err) {
      console.log(`[${i + 1}/${statements.length}] SKIP/ERR (${err.code || err.message}): ${label}`);
    }
  }
} finally {
  await conn.end();
}
