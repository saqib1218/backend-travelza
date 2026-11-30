const express = require("express");
const applicationRoutes = require("./applicationRoutes");
const authRoutes = require("./authRoutes");
const packageRoutes = require("./packageRoutes");
const queryRoutes = require("./queryRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.use("/auth", authRoutes);
router.use("/applications", applicationRoutes);
router.use("/packages", packageRoutes);
router.use("/queries", queryRoutes);

module.exports = router;
