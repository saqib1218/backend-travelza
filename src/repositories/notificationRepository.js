const pool = require("../db/pool");

const EVENTS = {
  SUBMITTED: "application_submitted",
  ACCEPTED: "application_accepted",
  REJECTED: "application_rejected",
};

const STATUS_EVENTS = {
  approved: EVENTS.ACCEPTED,
  rejected: EVENTS.REJECTED,
};

const EVENT_STATUS = {
  [EVENTS.ACCEPTED]: "approved",
  [EVENTS.REJECTED]: "rejected",
};

const OPPOSITE_EVENT = {
  [EVENTS.ACCEPTED]: EVENTS.REJECTED,
  [EVENTS.REJECTED]: EVENTS.ACCEPTED,
};

async function enqueue(client, {
  applicationId,
  eventType,
  recipientEmail,
  note = null,
  attachment = null,
  attachmentFilename = null,
}) {
  await client.query("SAVEPOINT email_notification");
  try {
    await client.query(
      `INSERT INTO email_notifications AS n
         (application_id, event_type, recipient_email, note, attachment, attachment_filename)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (application_id, event_type) DO UPDATE
         SET status = 'pending',
             attempts = 0,
             last_error = NULL,
             sent_at = NULL,
             message_id = NULL,
             recipient_email = EXCLUDED.recipient_email,
             note = EXCLUDED.note,
             attachment = EXCLUDED.attachment,
             attachment_filename = EXCLUDED.attachment_filename,
             updated_at = NOW()
         WHERE n.status = 'skipped'
            OR (n.status = 'sent' AND EXISTS (
                 SELECT 1 FROM email_notifications o
                 WHERE o.application_id = n.application_id
                   AND o.event_type = $7
                   AND o.status = 'sent'
                   AND o.sent_at > n.sent_at
               ))`,
      [
        applicationId,
        eventType,
        recipientEmail,
        note,
        attachment,
        attachmentFilename,
        OPPOSITE_EVENT[eventType] || null,
      ]
    );
    const { rows } = await client.query(
      `SELECT id FROM email_notifications
       WHERE application_id = $1 AND event_type = $2`,
      [applicationId, eventType]
    );
    await client.query("RELEASE SAVEPOINT email_notification");
    return rows[0] ? rows[0].id : null;
  } catch (err) {
    await client.query("ROLLBACK TO SAVEPOINT email_notification");
    console.error(
      JSON.stringify({
        level: "error",
        event: "email_notification_enqueue_failed",
        applicationId,
        eventType,
        code: err.code || "UNKNOWN",
        message: String(err.message).slice(0, 300),
      })
    );
    return null;
  }
}

async function claim(id) {
  const { rows } = await pool.query(
    `UPDATE email_notifications
     SET status = 'sending', attempts = attempts + 1, updated_at = NOW()
     WHERE id = $1 AND status IN ('pending', 'failed')
     RETURNING *`,
    [id]
  );
  return rows[0] || null;
}

async function finish(id, status, { error = null, messageId = null } = {}) {
  await pool.query(
    `UPDATE email_notifications
     SET status = $2::varchar,
         last_error = $3,
         message_id = COALESCE($4, message_id),
         sent_at = CASE WHEN $2::varchar = 'sent' THEN NOW() ELSE sent_at END,
         updated_at = NOW()
     WHERE id = $1`,
    [id, status, error, messageId]
  );
}

async function findRetryable({ maxAttempts, limit }) {
  const { rows } = await pool.query(
    `SELECT id FROM email_notifications
     WHERE status IN ('pending', 'failed') AND attempts < $1
     ORDER BY id
     LIMIT $2`,
    [maxAttempts, limit]
  );
  return rows.map((r) => r.id);
}

async function countByStatus() {
  const { rows } = await pool.query(
    `SELECT status, COUNT(*)::int AS count
     FROM email_notifications
     GROUP BY status
     ORDER BY status`
  );
  return rows;
}

module.exports = {
  EVENTS,
  STATUS_EVENTS,
  EVENT_STATUS,
  enqueue,
  claim,
  finish,
  findRetryable,
  countByStatus,
};
