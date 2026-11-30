import mysql from 'mysql2/promise';
import crypto from 'crypto';

async function main() {
  const conn = await mysql.createConnection('mysql://root:Mercipapa+1986@localhost:3306/tora_v29');

  // 1. تفعيل السيادة المطلقة للمطور (super_admin + owner + universal_id) لحساب ID 1
  const [[u]] = await conn.query("SELECT universal_id FROM nexus_users WHERE id = 1");
  const uid = u?.universal_id || ('TORA-ARCH-' + crypto.randomUUID().slice(0, 8).toUpperCase());
  await conn.query(
    "UPDATE nexus_users SET account_type = 'super_admin', role = 'owner', employee_id = 116, phone = '0559493287', first_name = 'Tarik', last_name = 'Ouldramdane', universal_id = ? WHERE id = 1",
    [uid]
  );

  // 2. إكمال رقم الهاتف والبريد في سجل الموظف ID 116 لنجاح المطابقة المهنية
  await conn.query(
    "UPDATE nexus_employees SET phone = '0559493287', email = 'ouldramdanet@gmail.com' WHERE id = 116"
  );

  // 3. منح عضوية شاملة على جميع الأقسام في BETOBAG (org_id = 1)
  const [mRows] = await conn.query("SELECT id FROM nexus_user_memberships WHERE user_id = 1 AND org_id = 1");
  const allDepts = JSON.stringify(["Magasin & achats", "Maintenance", "Production", "Comptabilité", "RH", "Direction", "Pesée & Réception"]);
  if (mRows.length === 0) {
    await conn.query(
      "INSERT INTO nexus_user_memberships (user_id, org_id, role, allowed_departments, status) VALUES (1, 1, 'owner', ?, 'active')",
      [allDepts]
    );
  } else {
    await conn.query(
      "UPDATE nexus_user_memberships SET role = 'owner', allowed_departments = ?, status = 'active' WHERE id = ?",
      [allDepts, mRows[0].id]
    );
  }

  const [[verifiedUser]] = await conn.query("SELECT id, name, email, role, account_type, universal_id, employee_id FROM nexus_users WHERE id = 1");
  const [[verifiedEmp]] = await conn.query("SELECT id, employee_no, name, job_title, phone, matricule FROM nexus_employees WHERE id = 116");
  console.log('UPDATED_USER:', verifiedUser);
  console.log('UPDATED_EMP:', verifiedEmp);
  await conn.end();
}
main().catch(console.error);
