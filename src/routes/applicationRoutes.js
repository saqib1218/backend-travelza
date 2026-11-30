const express = require("express");
const applicationController = require("../controllers/applicationController");
const { authenticateToken, requireRole } = require("../middleware/auth");
const pdfUpload = require("../middleware/pdfUpload");

const router = express.Router();

// Public endpoints
router.post("/", applicationController.createApplication);
router.get("/track/:trackingId", applicationController.trackApplication);

// Admin-only endpoints
router.get(
  "/",
  authenticateToken,
  requireRole("admin"),
  applicationController.listApplications
);
router.get(
  "/:id",
  authenticateToken,
  requireRole("admin"),
  applicationController.getById
);
router.patch(
  "/:id/status",
  authenticateToken,
  requireRole("admin"),
  pdfUpload,
  applicationController.updateStatus
);
router.patch(
  "/:id/payment",
  authenticateToken,
  requireRole("admin"),
  applicationController.updatePayment
);
router.delete(
  "/:id",
  authenticateToken,
  requireRole("admin"),
  applicationController.deleteApplication
);

module.exports = router;
