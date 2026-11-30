const pool = require("../db/pool");

async function findAll() {
  const { rows } = await pool.query(
    "SELECT * FROM packages ORDER BY created_at ASC"
  );
  return rows;
}

async function create(data) {
  const { name, destination, price, processingTime, description } = data;
  const { rows } = await pool.query(
    `INSERT INTO packages (name, destination, price, processing_time, description)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, destination, price, processingTime, description]
  );
  return rows[0];
}

async function update(id, data) {
  const { name, destination, price, processingTime, description, isActive } = data;
  const { rows } = await pool.query(
    `UPDATE packages SET
       name = COALESCE($1, name),
       destination = COALESCE($2, destination),
       price = COALESCE($3, price),
       processing_time = COALESCE($4, processing_time),
       description = COALESCE($5, description),
       is_active = COALESCE($6, is_active),
       updated_at = NOW()
     WHERE id = $7
     RETURNING *`,
    [name, destination, price, processingTime, description, isActive, id]
  );
  return rows[0] || null;
}

async function remove(id) {
  const { rows } = await pool.query(
    "DELETE FROM packages WHERE id = $1 RETURNING id",
    [id]
  );
  return rows[0] || null;
}

module.exports = { findAll, create, update, remove };
