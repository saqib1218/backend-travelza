const express = require("express");
const packageController = require("../controllers/packageController");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", packageController.list);
router.post("/", authenticateToken, requireRole("admin"), packageController.create);
router.patch("/:id", authenticateToken, requireRole("admin"), packageController.update);
router.delete("/:id", authenticateToken, requireRole("admin"), packageController.remove);

module.exports = router;
