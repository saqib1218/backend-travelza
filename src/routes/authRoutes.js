const express = require("express");
const authController = require("../controllers/authController");

const router = express.Router();

router.post("/admin/login", authController.adminLogin);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);

module.exports = router;
