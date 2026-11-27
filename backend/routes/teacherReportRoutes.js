const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const teacherReportsCtrl = require("../controllers/teacherReportsController");

router.use(requireAuth);

router.get(
  "/obe/:courseId",
  requireRole("teacher", "admin"),
  teacherReportsCtrl.obeReport
);

module.exports = router;
