
const express = require("express");

const { body, param, validationResult } = require("express-validator");
const {
  getTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  bulkCreateTeachers, // ⭐ new import
} = require("../controllers/teacherController");
const { requireAuth, requireRole } = require("../middleware/auth");
const multer = require("multer"); // ⭐ for file upload

const router = express.Router();

// store uploaded file on disk (e.g., ./uploads/)
const upload = multer({ dest: "uploads/" });;


// Placeholder for auth
// router.use(requireAuth);
// router.use(requireRole("admin"));

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation Errors:", errors.array());
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const strongPassword = (value) => {
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(value)) {
    throw new Error(
      "Password must be at least 8 characters with uppercase, lowercase, number, and special character"
    );
  }
  return true;
};

router.get("/", getTeachers);

// ⭐ NEW: Bulk upload teachers (CSV / Excel)
// expects field name "file" and uses the bulkCreateTeachers controller
router.post(
  "/bulk",
  // requireAuth, requireRole("admin"), // uncomment when enabling auth globally
  upload.single("file"),
  bulkCreateTeachers
);

router.post(
  "/",
  [
    body("cnic")
      .matches(/^\d{5}-\d{7}-\d{1}$/)
      .withMessage("Invalid CNIC format"),
    body("username").isEmail().withMessage("Invalid email format"),
    body("password").custom(strongPassword),
    body("confirmPassword").custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
    body("name").notEmpty().withMessage("Name is required"),
    body("department").notEmpty().withMessage("Department is required"),
    body("designation").notEmpty().withMessage("Designation is required"),
    body("program").notEmpty().withMessage("Program is required"),
  ],
  handleValidationErrors,
  createTeacher
);

router.put(
  "/:userId",
  [
    param("userId")
      .matches(/^\d{5}-\d{7}-\d{1}$/)
      .withMessage("Invalid CNIC format"),
    body("username").optional().isEmail().withMessage("Invalid email format"),
    body("password").optional().custom(strongPassword),
    body("confirmPassword")
      .optional()
      .custom((value, { req }) => {
        if (req.body.password && value !== req.body.password) {
          throw new Error("Passwords do not match");
        }
        return true;
      }),
    body("name").optional().notEmpty().withMessage("Name cannot be empty"),
    body("department")
      .optional()
      .notEmpty()
      .withMessage("Department cannot be empty"),
    body("designation")
      .optional()
      .notEmpty()
      .withMessage("Designation cannot be empty"),
    body("program")
      .optional()
      .notEmpty()
      .withMessage("Program cannot be empty"),
    body("status")
      .optional()
      .isIn(["active", "inactive"])
      .withMessage("Status must be active or inactive"),
  ],
  handleValidationErrors,
  updateTeacher
);

router.delete(
  "/:userId",
  [
    param("userId")
      .matches(/^\d{5}-\d{7}-\d{1}$/)
      .withMessage("Invalid CNIC format"),
  ],
  handleValidationErrors,
  deleteTeacher
);

module.exports = router;
