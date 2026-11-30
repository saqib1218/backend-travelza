const fs = require("fs");
const path = require("path");
const env = require("../config/env");
const { EVENTS } = require("../repositories/notificationRepository");

const TEMPLATE_DIR = path.join(__dirname, "..", "templates", "emails");

const VISA_TYPE_LABELS = {
  tourism: "Tourism",
  business: "Business visit",
  family: "Visit family or friends",
};

const EVENT_CONFIG = {
  [EVENTS.SUBMITTED]: {
    file: "applicationSubmitted.html",
    subject: (id) =>
      `Your Travelza Application Has Been Successfully Submitted – ${id}`,
    eyebrow: "Application received",
    headline: "Your application has been submitted.",
    preheader: "We have received your application. Your Application ID is inside.",
    statusLabel: "Submitted",
    statusBg: "#dbeafe",
    statusColor: "#1e40af",
    dateLabel: "Submitted on",
    dateField: "created_at",
  },
  [EVENTS.ACCEPTED]: {
    file: "applicationAccepted.html",
    subject: (id) => `Your Travelza Application Has Been Accepted – ${id}`,
    eyebrow: "Application update",
    headline: "Your application has been accepted by Travelza.",
    preheader: "The Travelza team has reviewed and accepted your application.",
    statusLabel: "Accepted",
    statusBg: "#dcfce7",
    statusColor: "#166534",
    dateLabel: "Status updated on",
    dateField: "updated_at",
  },
  [EVENTS.REJECTED]: {
    file: "applicationRejected.html",
    subject: (id) => `Update Regarding Your Travelza Application – ${id}`,
    eyebrow: "Application update",
    headline: "An update on your Travelza application.",
    preheader: "There is an update to the status of your Travelza application.",
    statusLabel: "Rejected",
    statusBg: "#fee2e2",
    statusColor: "#991b1b",
    dateLabel: "Status updated on",
    dateField: "updated_at",
  },
};

const cache = {};

function loadTemplate(file) {
  if (!cache[file]) {
    cache[file] = fs.readFileSync(path.join(TEMPLATE_DIR, file), "utf8");
  }
  return cache[file];
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fill(template, vars) {
  return template.replace(
    /\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g,
    (match, rawKey, key) => {
      const name = rawKey || key;
      if (!(name in vars)) {
        throw new Error(`Email template variable missing: ${name}`);
      }
      return rawKey ? String(vars[name]) : escapeHtml(vars[name]);
    }
  );
}

function htmlToText(html) {
  return html
    .replace(/\s+/g, " ")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function logoHtml() {
  if (env.emailLogoUrl) {
    return `<img src="${escapeHtml(env.emailLogoUrl)}" alt="Travelza" height="40" style="display:block;border:0;height:40px;width:auto;">`;
  }
  return '<span style="font-size:26px;font-weight:800;letter-spacing:-0.5px;color:#0b2545;">Travelza</span>';
}

function noteBlockHtml(note) {
  if (!note || !String(note).trim()) return "";
  return `<tr>
          <td class="tz-pad" style="padding:12px 36px 8px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fce9db;border-radius:10px;">
              <tr>
                <td style="padding:16px 18px;">
                  <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#5b6b7c;">Message from our team</p>
                  <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#0b2545;">${escapeHtml(note)}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>`;
}

function render(eventType, application, { note = null } = {}) {
  const config = EVENT_CONFIG[eventType];
  if (!config) {
    throw new Error(`Unknown email event type: ${eventType}`);
  }

  const trackingId = application.tracking_id;
  const trackUrl = `${env.frontendUrl}/track-application`;
  const subject = config.subject(trackingId);
  const visaType =
    VISA_TYPE_LABELS[application.visa_type] || application.visa_type;
  const dateValue = formatDate(application[config.dateField]);

  const [intro, closing] = loadTemplate(config.file).split("<!--split-->");
  if (closing === undefined) {
    throw new Error(`Email template ${config.file} is missing <!--split-->`);
  }

  const html = fill(loadTemplate("layout.html"), {
    subject,
    preheader: config.preheader,
    logo: logoHtml(),
    eyebrow: config.eyebrow,
    headline: config.headline,
    customerName: application.full_name,
    intro,
    closing,
    trackingId,
    applicantName: application.full_name,
    destination: application.destination,
    visaType,
    dateLabel: config.dateLabel,
    dateValue,
    statusLabel: config.statusLabel,
    statusBg: config.statusBg,
    statusColor: config.statusColor,
    noteBlock: noteBlockHtml(note),
    trackUrl,
    supportEmail: env.supportEmail,
    contactUrl: `${env.frontendUrl}/contact`,
    frontendUrl: env.frontendUrl,
    year: new Date().getFullYear(),
  });

  const text = [
    `Dear ${application.full_name},`,
    htmlToText(intro),
    [
      `Application ID: ${trackingId}`,
      `Applicant: ${application.full_name}`,
      `Destination: ${application.destination}`,
      `Visa type: ${visaType}`,
      `${config.dateLabel}: ${dateValue}`,
      `Travelza status: ${config.statusLabel}`,
    ].join("\n"),
    `Track your application: ${trackUrl}\nEnter your Application ID on the tracking page to see your current status.`,
    note && String(note).trim() ? `Message from our team:\n${note}` : null,
    htmlToText(closing),
    "Best regards,\nTravelza Support Team",
    `Need help? Email ${env.supportEmail} or visit ${env.frontendUrl}/contact and quote your Application ID.`,
    "Travelza is a private consultancy and is not a government agency. Visa decisions are made by the relevant government authorities.",
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject, html, text };
}

module.exports = { render, escapeHtml };
