import mysql from "mysql2/promise";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const sql = readFileSync("db/migrations/0000_v366_integration.sql", "utf8");
const statements = sql
  .split("--> statement-breakpoint")
  .map(statement => statement.trim())
  .filter(Boolean);
const connection = await mysql.createConnection(process.env.DATABASE_URL as string);
try {
  for (let index = 0; index < statements.length; index += 1) {
    console.log(`Applying statement ${index + 1}/${statements.length}`);
    await connection.query(statements[index]);
  }
  const hash = createHash("sha256").update(sql).digest("hex");
  await connection.query(
    "INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)",
    [hash, 1795203996681]
  );
  console.log(`Migration applied: ${statements.length} reviewed statements.`);
} catch (error) {
  console.error("Migration statement failed:", error);
  process.exitCode = 1;
} finally {
  await connection.end();
}
