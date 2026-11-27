const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/studentDashboardController");


router.use(requireAuth);
// Removed global requireRole("student") to avoid blocking other /api routes

router.get("/students/me/courses", requireRole("student"), ctrl.myCourses);


router.get(
  "/students/me/courses/:courseId/attendance",
  requireRole("student"),
  ctrl.myAttendanceForCourse
);

router.get(
  "/students/me/courses/:courseId/marks",
  requireRole("student"),
  ctrl.myMarksForCourse
);

router.get(
  "/students/me/courses/:courseId/obe",
  requireRole("student"),
  ctrl.myObeReportForCourse
);
router.get(
  "/students/me/courses/:courseId/predictions",
  requireRole("student"),
  ctrl.myCloPredictionsForCourse
);

module.exports = router;
