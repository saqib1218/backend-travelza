const pool = require("../db/pool");
const notificationRepository = require("../repositories/notificationRepository");
const emailService = require("./emailService");
const emailTemplates = require("./emailTemplates");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ATTEMPTS = 5;

let warnedNotConfigured = false;

function log(level, event, fields) {
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...fields,
  });
  if (level === "error") console.error(line);
  else console.log(line);
}

async function dispatch(notificationId) {
  if (!notificationId) return "none";

  if (!emailService.isConfigured()) {
    if (!warnedNotConfigured) {
      warnedNotConfigured = true;
      log("error", "email_smtp_not_configured", {});
    }
    return "not_configured";
  }

  let claimed = null;
  let outcome = "failed";
  try {
    claimed = await notificationRepository.claim(notificationId);
    if (!claimed) return "not_claimed";

    const context = {
      notificationId: claimed.id,
      applicationId: claimed.application_id,
      eventType: claimed.event_type,
      attempt: claimed.attempts,
    };

    const { rows } = await pool.query(
      "SELECT * FROM applications WHERE id = $1",
      [claimed.application_id]
    );
    const application = rows[0];
    const expectedStatus =
      notificationRepository.EVENT_STATUS[claimed.event_type];

    let skipReason = null;
    if (!application) skipReason = "application_not_found";
    else if (expectedStatus && application.status !== expectedStatus)
      skipReason = "status_no_longer_matches";
    else if (!EMAIL_RE.test(claimed.recipient_email))
      skipReason = "invalid_recipient";

    if (skipReason) {
      await notificationRepository.finish(claimed.id, "skipped", {
        error: skipReason,
      });
      log("info", "email_skipped", { ...context, reason: skipReason });
      return "skipped";
    }

    const message = emailTemplates.render(claimed.event_type, application, {
      note: claimed.note,
    });
    const attachments = claimed.attachment
      ? [
          {
            filename: claimed.attachment_filename || "attachment.pdf",
            content: claimed.attachment,
          },
        ]
      : undefined;
    const messageId = await emailService.send({
      to: claimed.recipient_email,
      ...message,
      attachments,
    });
    outcome = "sent";

    try {
      await notificationRepository.finish(claimed.id, "sent", { messageId });
    } catch (err) {
      log("error", "email_sent_but_not_recorded", {
        ...context,
        code: err.code || "UNKNOWN",
      });
      return outcome;
    }
    log("info", "email_sent", context);
    return outcome;
  } catch (err) {
    const error = emailService.describeError(err);
    log("error", "email_failed", {
      notificationId,
      applicationId: claimed ? claimed.application_id : null,
      eventType: claimed ? claimed.event_type : null,
      ...error,
    });
    if (claimed && outcome !== "sent") {
      await notificationRepository
        .finish(claimed.id, "failed", {
          error: `${error.code}: ${error.message}`,
        })
        .catch((dbErr) =>
          log("error", "email_failure_not_recorded", {
            notificationId,
            code: dbErr.code || "UNKNOWN",
          })
        );
    }
    return outcome;
  }
}

async function retryPending({ limit = 50 } = {}) {
  const ids = await notificationRepository.findRetryable({
    maxAttempts: MAX_ATTEMPTS,
    limit,
  });
  const results = {};
  for (const id of ids) {
    const outcome = await dispatch(id);
    results[outcome] = (results[outcome] || 0) + 1;
  }
  return { processed: ids.length, results };
}

module.exports = { dispatch, retryPending };
