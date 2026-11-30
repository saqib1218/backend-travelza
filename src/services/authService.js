const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const adminUserRepository = require("../repositories/adminUserRepository");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");

function signTokens(payload) {
  const accessToken = jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
  const refreshToken = jwt.sign(payload, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
  });
  return { accessToken, refreshToken };
}

async function adminLogin(email, password) {
  const admin = await adminUserRepository.findByEmail(email);
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    throw new ApiError(401, "Invalid credentials.");
  }
  if (!admin.is_active) {
    throw new ApiError(403, "Admin account is deactivated.");
  }

  const payload = {
    id: admin.id,
    email: admin.email,
    type: "admin",
    role: admin.role,
  };
  const { accessToken, refreshToken } = signTokens(payload);

  return {
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    accessToken,
    refreshToken,
  };
}

function refresh(refreshToken) {
  try {
    const decoded = jwt.verify(refreshToken, env.jwt.refreshSecret);
    const payload = {
      id: decoded.id,
      email: decoded.email,
      type: decoded.type,
      role: decoded.role,
    };
    return signTokens(payload);
  } catch {
    throw new ApiError(403, "Invalid or expired refresh token.");
  }
}

module.exports = { adminLogin, refresh };
