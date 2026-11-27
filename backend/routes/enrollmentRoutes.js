
const express = require("express");
const { body, validationResult } = require("express-validator");
const router = express.Router();

const ctrl = require("../controllers/enrollmentController");
const enrollmentReportController = require("../controllers/enrollmentReportController"); // 🔹 existing

// 🔹 NEW: multer for file upload
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

// async wrapper
const aw = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// body validator (studentId + courseId required)
const pairValidator = [
  body("studentId")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("studentId is required"),
  body("courseId")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("courseId is required"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        ok: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }
    next();
  },
];

// 🔹 Existing endpoints
// mounted as: app.use("/api/enrollments", enrollmentRoutes);
router.get("/", aw(ctrl.list));
router.post("/enroll", pairValidator, aw(ctrl.enroll));
router.post("/unenroll", pairValidator, aw(ctrl.unenroll)); // keep POST

// 🔹 NEW: Bulk enroll via CSV / Excel
// POST /api/enrollments/bulk
router.post(
  "/bulk",
  upload.single("file"),
  aw(ctrl.bulkEnrollStudents)
);

// 🔹 Existing: enriched enrollments with Student.registrationNumber
router.get(
  "/with-student",
  aw(enrollmentReportController.getEnrollmentsWithStudent)
);

module.exports = router;
