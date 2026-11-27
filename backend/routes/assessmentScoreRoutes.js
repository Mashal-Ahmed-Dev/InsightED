// backend/routes/assessmentScoreRoutes.js
const express = require("express");
const ctrl = require("../controllers/assessmentScoreController");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

// Apply auth middleware to all routes
router.use(requireAuth);

// Allow teachers and admins to manage assessment scores
router.get("/", requireRole('admin', 'teacher'), ctrl.list);
router.post("/bulk", requireRole('admin', 'teacher'), ctrl.bulkUpsert);
router.delete("/one", requireRole('admin', 'teacher'), ctrl.removeOne);

// Excel Bulk Upload
router.get("/template", requireRole('admin', 'teacher'), ctrl.getMarksTemplate);
router.post("/bulk-upload", requireRole('admin', 'teacher'), upload.single("file"), ctrl.bulkUploadMarks);

module.exports = router;
