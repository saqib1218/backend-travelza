const nodemailer = require("nodemailer");
const env = require("../config/env");

let transporter = null;

function isConfigured() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
    });
  }
  return transporter;
}

function describeError(err) {
  let message = String((err && err.message) || err || "Unknown error");
  if (env.smtp.pass) {
    message = message.split(env.smtp.pass).join("[redacted]");
  }
  return {
    code: (err && err.code) || "UNKNOWN",
    responseCode: (err && err.responseCode) || null,
    message: message.slice(0, 300),
  };
}

async function verify() {
  if (!isConfigured()) {
    return { ok: false, error: { code: "SMTP_NOT_CONFIGURED" } };
  }
  try {
    await getTransporter().verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: describeError(err) };
  }
}

async function send({ to, subject, html, text, attachments }) {
  const info = await getTransporter().sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
    attachments: Array.isArray(attachments) && attachments.length
      ? attachments
      : undefined,
  });
  return info.messageId || null;
}

module.exports = { isConfigured, verify, send, describeError };
