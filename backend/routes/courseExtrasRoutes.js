// backend/routes/courseExtrasRoutes.js
const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/courseExtrasController");

router.use(requireAuth);

router.get(
  "/courses/:courseId/students",
  requireRole("teacher", "admin"),
  ctrl.courseStudents
);

router.get(
  "/courses/:courseId/assessment-types",
  requireRole("teacher", "admin"),
  ctrl.assessmentTypes
);

router.get(
  "/assessments/marks/template",
  requireRole("teacher", "admin"),
  ctrl.template
);

router.post(
  "/assessments/marks",
  requireRole("teacher", "admin"),
  ctrl.submitMarks
);

router.post(
  "/assessments/marks/bulk",
  requireRole("teacher", "admin"),
  ctrl.submitMarksBulk
);

// Summary of all assessments with marks for a course
router.get(
  "/courses/:courseId/assessments/summary",
  requireRole("teacher", "admin"),
  ctrl.getAssessmentSummary
);

module.exports = router;
