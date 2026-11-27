
// backend/routes/courseRoutes.js
const express = require("express");
const router = express.Router();

const courseCtrl = require("../controllers/courseController");
const assessmentPlanCtrl = require("../controllers/assessmentPlanController");
const { requireAuth, requireRole } = require("../middleware/auth");

// NEW: multer for file uploads (CSV / Excel)
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

// All course routes require auth
router.use(requireAuth);

// LIST all courses (admin + teacher)
router.get("/", requireRole("admin", "teacher"), courseCtrl.getCourses);

// CREATE course (admin only)
router.post("/", requireRole("admin"), courseCtrl.createCourse);

// ⬇️ NEW: BULK UPLOAD COURSES (admin only)
// POST /api/courses/bulk
// Accepts multipart/form-data with a "file" field (CSV / Excel)
router.post(
  "/bulk",
  requireRole("admin"),
  upload.single("file"),
  courseCtrl.bulkUploadCourses
);

// UPDATE course (admin only)
router.put("/:id", requireRole("admin"), courseCtrl.updateCourse);

// DELETE course (admin only)
router.delete("/:id", requireRole("admin"), courseCtrl.deleteCourse);

/**
 * Assessment–CLO mapping (Assessment Plan)
 *
 * GET  /api/courses/:id/assessment-plan   -> load mapping
 * POST /api/courses/:id/assessment-plan   -> save mapping
 */
router.get(
  "/:id/assessment-plan",
  requireRole("admin", "teacher"),
  assessmentPlanCtrl.getAssessmentPlan
);

router.post(
  "/:id/assessment-plan",
  requireRole("admin"),
  assessmentPlanCtrl.saveAssessmentPlan
);

module.exports = router;
