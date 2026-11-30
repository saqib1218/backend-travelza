const pool = require("../db/pool");
const notificationRepository = require("./notificationRepository");

async function createMany(applicants) {
  const client = await pool.connect();
  const created = [];
  try {
    await client.query("BEGIN");
    for (const a of applicants) {
      const { rows } = await client.query(
        `INSERT INTO applications
           (tracking_id, full_name, email, phone, destination, visa_type, travellers)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          a.trackingId,
          a.fullName,
          a.email,
          a.phone,
          a.destination,
          a.visaType,
          JSON.stringify(a.travellers || []),
        ]
      );
      const application = rows[0];
      const notificationId = await notificationRepository.enqueue(client, {
        applicationId: application.id,
        eventType: notificationRepository.EVENTS.SUBMITTED,
        recipientEmail: application.email,
      });
      created.push({ application, notificationId });
    }
    await client.query("COMMIT");
    return created;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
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

async function updateStatus(
  id,
  status,
  { note = null, attachment = null, attachmentFilename = null } = {}
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT status FROM applications WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (current.rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }
    const previousStatus = current.rows[0].status;

    const { rows } = await client.query(
      `UPDATE applications
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );
    const application = rows[0];

    let notificationId = null;
    const eventType = notificationRepository.STATUS_EVENTS[status];
    if (eventType && previousStatus !== status) {
      notificationId = await notificationRepository.enqueue(client, {
        applicationId: application.id,
        eventType,
        recipientEmail: application.email,
        note,
        attachment,
        attachmentFilename,
      });
    }

    await client.query("COMMIT");
    return { application, notificationId };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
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
  createMany,
  findByTrackingId,
  findById,
  findAll,
  updateStatus,
  updatePayment,
  remove,
};
