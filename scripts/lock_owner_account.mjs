import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "../api/queries/connection.ts";
import { users } from "../db/schema.ts";
import { hashPassword } from "../api/local-auth.ts";

const args = process.argv.slice(2);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 ? args[idx + 1] : undefined;
};

const targetEmail = (getArg("--email") || "ouldramdanet@gmail.com").trim().toLowerCase();
const newPassword = getArg("--password");
const restoreMode = args.includes("--restore");
const snapshotPath = path.resolve(process.cwd(), "backups_pwd_ui/owner_identity_snapshot.json");

async function run() {
  const db = getDb();
  let rows = await db.select().from(users);
  let owner =
    rows.find((u) => String(u.email || "").toLowerCase() === targetEmail) ||
    rows.find((u) => u.role === "owner");

  let savedSnapshot = null;
  if (fs.existsSync(snapshotPath)) {
    try {
      savedSnapshot = JSON.parse(fs.readFileSync(snapshotPath, "utf8"));
    } catch {}
  }

  // إذا كان الحساب مفقوداً بسبب نسخة جديدة أو تهيئة قاعدة البيانات، نعيد إنشاءه فوراً من اللقطة
  if (!owner && savedSnapshot) {
    await db.insert(users).values({
      id: savedSnapshot.id,
      email: savedSnapshot.email || targetEmail,
      name: savedSnapshot.name || "Tarik Ouldramdane",
      role: "owner",
      orgId: savedSnapshot.orgId,
      passwordHash: savedSnapshot.passwordHash,
    });
    rows = await db.select().from(users);
    owner = rows.find((u) => String(u.email || "").toLowerCase() === targetEmail);
    console.log("OWNER_RESTORED_FROM_SNAPSHOT=OK");
  }

  if (!owner) {
    console.error("NO_USER_FOUND_AND_NO_SNAPSHOT");
    process.exit(1);
  }

  const updates = { role: "owner" };
  if (newPassword) {
    if (newPassword.length < 8) {
      console.error("PASSWORD_TOO_SHORT_MIN_8");
      process.exit(1);
    }
    updates.passwordHash = hashPassword(newPassword);
    console.log("OWNER_PASSWORD_UPDATED_FOR_ID=" + owner.id);
  } else if (restoreMode && savedSnapshot?.passwordHash) {
    updates.passwordHash = savedSnapshot.passwordHash;
    console.log("OWNER_PASSWORD_HASH_RESTORED_FROM_SNAPSHOT=OK");
  }

  await db.update(users).set(updates).where(eq(users.id, owner.id));

  const updatedRows = await db.select().from(users);
  const currentOwner = updatedRows.find((u) => u.id === owner.id) || owner;
  const safeSnapshot = {
    id: currentOwner.id,
    email: currentOwner.email,
    name: currentOwner.name || "Tarik Ouldramdane",
    role: "owner",
    orgId: currentOwner.orgId,
    passwordHash: currentOwner.passwordHash,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(snapshotPath, JSON.stringify(safeSnapshot, null, 2), "utf8");
  console.log("SOVEREIGN_OWNER_LOCKED=" + safeSnapshot.email + " | ROLE=" + safeSnapshot.role + " | SNAPSHOT_SAVED=OK");
}

run().catch((err) => {
  console.error("LOCK_SCRIPT_ERROR:", err?.message || err);
  process.exit(1);
});
