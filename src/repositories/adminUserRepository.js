const pool = require("../db/pool");

async function findByEmail(email) {
  const { rows } = await pool.query(
    "SELECT * FROM admin_users WHERE email = $1",
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const { rows } = await pool.query(
    "SELECT id, email, name, role, is_active, created_at FROM admin_users WHERE id = $1",
    [id]
  );
  return rows[0] || null;
}

module.exports = { findByEmail, findById };
