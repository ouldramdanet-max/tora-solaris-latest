import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection('mysql://root:Mercipapa+1986@localhost:3306/tora_v29');
  const [tables] = await conn.query("SHOW TABLES");
  console.log('TABLES:', tables.map(t => Object.values(t)[0]));
  const [users] = await conn.query("SELECT * FROM nexus_users");
  console.log('USERS:', users.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, universal_id: u.universal_id })));
  const [emps] = await conn.query("SELECT * FROM nexus_employees WHERE lower(last_name) LIKE '%ramdane%' OR lower(first_name) LIKE '%tarik%'");
  console.log('EMP:', emps);
  await conn.end();
}
main().catch(console.error);
