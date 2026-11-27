// // backend/routes/teacherCourseRoutes.js
// const express = require("express");
// const router = express.Router();
// const { requireAuth, requireRole } = require("../middleware/auth");
// const ctrl = require("../controllers/teacherCourseController");

// router.use(requireAuth);
// router.get("/teachers/me/courses", requireRole('teacher','admin'), ctrl.myCourses);

// router.post(
//   "/teachers/courses/:courseId/assessments",
//   requireRole("teacher", "admin"),
//   ctrl.upsertAssessmentForTeacher
// );

// // ✅ NEW – Delete all marks for one assessment in this teacher's course
// router.delete(
//   "/teachers/courses/:courseId/assessments/:assessmentName",
//   requireRole("teacher", "admin"),
//   ctrl.deleteAssessmentForTeacher
// );


// module.exports = router;
// backend/routes/teacherCourseRoutes.js
const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/teacherCourseController");

router.use(requireAuth);

router.get(
  "/teachers/me/courses",
  requireRole("teacher", "admin"),
  ctrl.myCourses
);

router.post(
  "/teachers/courses/:courseId/assessments",
  requireRole("teacher", "admin"),
  ctrl.upsertAssessmentForTeacher
);

// ✅ Delete all marks for one assessment in this teacher's course
router.delete(
  "/teachers/courses/:courseId/assessments/:assessmentName",
  requireRole("teacher", "admin"),
  ctrl.deleteAssessmentForTeacher
);

// ✅ NEW – List interventions per course/CLO
// GET /api/teachers/courses/:courseId/interventions?part=Theory|Lab&cloCode=CLO-1
router.get(
  "/teachers/courses/:courseId/interventions",
  requireRole("teacher", "admin"),
  ctrl.getInterventionsForCourseClo
);

// ✅ NEW – Add teacher intervention for one student & CLO
// POST /api/teachers/courses/:courseId/students/:studentId/clos/:cloCode/teacher-interventions
router.post(
  "/teachers/courses/:courseId/students/:studentId/clos/:cloCode/teacher-interventions",
  requireRole("teacher", "admin"),
  ctrl.addTeacherIntervention
);

// ✅ NEW – Delete teacher intervention by index
// DELETE /api/teachers/courses/:courseId/students/:studentId/clos/:cloCode/teacher-interventions/:index
router.delete(
  "/teachers/courses/:courseId/students/:studentId/clos/:cloCode/teacher-interventions/:index",
  requireRole("teacher", "admin"),
  ctrl.deleteTeacherIntervention
);

module.exports = router;
