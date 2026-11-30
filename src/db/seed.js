const bcrypt = require("bcryptjs");
const pool = require("./pool");
const env = require("../config/env");

async function seed() {
  const passwordHash = await bcrypt.hash(env.admin.password, 10);
  try {
    await pool.query(
      `INSERT INTO admin_users (email, password_hash, name, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         name = EXCLUDED.name,
         role = 'admin',
         is_active = TRUE,
         updated_at = NOW()`,
      [env.admin.email, passwordHash, env.admin.name]
    );
    console.log(`Seeded admin user: ${env.admin.email}`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
