const express = require("express");
const ctrl = require("../controllers/attendanceController");
const { requireAuth, requireRole } = require("../middleware/auth");
const multer = require("multer");

const router = express.Router();

// Configure multer for file uploads
const upload = multer({ dest: "uploads/" });

// Apply auth and role middleware to all routes
router.use(requireAuth);
router.use(requireRole('admin', 'teacher'));

// Attendance sheet routes
router.get("/days", ctrl.listDays);
router.get("/sheet", ctrl.getSheet);
router.post("/sheet", ctrl.upsertSheet);
router.patch("/sheet/row", ctrl.patchRow);
router.delete("/sheet", ctrl.removeSheet);

// Bulk upload routes
router.get("/template", ctrl.getTemplate);
router.post("/bulk-upload", upload.single("file"), ctrl.bulkUpload);

module.exports = router;
