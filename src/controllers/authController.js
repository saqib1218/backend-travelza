const authService = require("../services/authService");
const env = require("../config/env");

const COOKIE_PATH = "/api/auth";

function setRefreshCookie(res, refreshToken) {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: env.nodeEnv === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: COOKIE_PATH,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie("refreshToken", { path: COOKIE_PATH });
}

async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    }
    const result = await authService.adminLogin(email, password);
    setRefreshCookie(res, result.refreshToken);
    res.json({ admin: result.admin, accessToken: result.accessToken });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(400).json({ message: "Refresh token is required." });
    }
    const tokens = authService.refresh(token);
    setRefreshCookie(res, tokens.refreshToken);
    res.json({ accessToken: tokens.accessToken });
  } catch (err) {
    clearRefreshCookie(res);
    next(err);
  }
}

function logout(req, res) {
  clearRefreshCookie(res);
  res.json({ message: "Logged out." });
}

module.exports = { adminLogin, refresh, logout };
