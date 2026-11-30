require("dotenv").config();

const env = {
  port: parseInt(process.env.PORT || "5000", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigin: (process.env.CORS_ORIGIN ||
    "http://localhost:3000,http://localhost:3001")
    .split(",")
    .map((s) => s.trim()),
  jwt: {
    secret: process.env.JWT_SECRET || "travelza-dev-secret",
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshSecret:
      process.env.JWT_REFRESH_SECRET || "travelza-dev-refresh-secret",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },
  admin: {
    email: process.env.ADMIN_EMAIL || "admin@travelza.com",
    password: process.env.ADMIN_PASSWORD || "admin123",
    name: process.env.ADMIN_NAME || "Travelza Admin",
  },
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "",
  },
  frontendUrl: (process.env.FRONTEND_URL || "https://travelza.co").replace(
    /\/+$/,
    ""
  ),
  supportEmail:
    process.env.SUPPORT_EMAIL || process.env.SMTP_USER || "contact@travelza.co",
  emailLogoUrl: process.env.EMAIL_LOGO_URL || "",
  db: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    database: process.env.DB_NAME || "travelza",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
  },
};

module.exports = env;
