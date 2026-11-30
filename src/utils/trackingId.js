const crypto = require("crypto");

function generateTrackingId() {
  const year = new Date().getFullYear();
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TRV-${year}-${random}`;
}

module.exports = { generateTrackingId };
