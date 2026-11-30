const pool = require("../db/pool");

async function create(data) {
  const { trackingId, fullName, email, phone, destination, visaType, travellers } = data;
  const { rows } = await pool.query(
    `INSERT INTO applications
       (tracking_id, full_name, email, phone, destination, visa_type, travellers)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [trackingId, fullName, email, phone, destination, visaType, JSON.stringify(travellers || [])]
  );
  return rows[0];
}

async function findByTrackingId(trackingId) {
  const { rows } = await pool.query(
    "SELECT * FROM applications WHERE tracking_id = $1",
    [trackingId]
  );
  return rows[0] || null;
}

async function findAll({ status, limit = 20, offset = 0 } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  params.push(limit, offset);

  const { rows } = await pool.query(
    `SELECT * FROM applications ${where}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(
    "SELECT * FROM applications WHERE id = $1",
    [id]
  );
  return rows[0] || null;
}

async function updateStatus(id, status) {
  const { rows } = await pool.query(
    `UPDATE applications
     SET status = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [status, id]
  );
  return rows[0] || null;
}

async function updatePayment(id, paymentStatus) {
  const { rows } = await pool.query(
    `UPDATE applications
     SET payment_status = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [paymentStatus, id]
  );
  return rows[0] || null;
}

async function remove(id) {
  const { rows } = await pool.query(
    "DELETE FROM applications WHERE id = $1 RETURNING id",
    [id]
  );
  return rows[0] || null;
}

module.exports = {
  create,
  findByTrackingId,
  findById,
  findAll,
  updateStatus,
  updatePayment,
  remove,
};
