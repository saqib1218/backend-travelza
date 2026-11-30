const express = require("express");
const queryController = require("../controllers/queryController");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Public — contact form
router.post("/", queryController.createQuery);

// Admin-only
router.get("/", authenticateToken, requireRole("admin"), queryController.listQueries);
router.patch("/:id/status", authenticateToken, requireRole("admin"), queryController.updateQueryStatus);
router.delete("/:id", authenticateToken, requireRole("admin"), queryController.deleteQuery);

module.exports = router;
