const pool = require("../db/pool");

async function create(data) {
  const { name, email, phone, topic, message } = data;
  const { rows } = await pool.query(
    `INSERT INTO queries (name, email, phone, topic, message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, email, phone || null, topic, message]
  );
  return rows[0];
}

async function findAll({ status } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await pool.query(
    `SELECT * FROM queries ${where} ORDER BY created_at DESC`,
    params
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query("SELECT * FROM queries WHERE id = $1", [id]);
  return rows[0] || null;
}

async function updateStatus(id, status) {
  const { rows } = await pool.query(
    `UPDATE queries SET status = $1, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [status, id]
  );
  return rows[0] || null;
}

async function remove(id) {
  const { rows } = await pool.query(
    "DELETE FROM queries WHERE id = $1 RETURNING id",
    [id]
  );
  return rows[0] || null;
}

module.exports = { create, findAll, findById, updateStatus, remove };
