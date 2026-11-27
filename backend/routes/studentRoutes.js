const express = require("express");
const {
  getStudents,
  getStudentsList,
  createStudent,
  updateStudent,
  deleteStudent,
  bulkCreateStudents, // ⬅️ new import
} = require("../controllers/studentController");
const { requireAuth, requireRole } = require("../middleware/auth");
const multer = require("multer");

// store uploaded file on disk (e.g., ./uploads/)
const upload = multer({ dest: "uploads/" });

const router = express.Router();

// Placeholder for auth - uncomment when ready
// router.use(requireAuth);
// router.use(requireRole("admin"));

router.get("/", getStudents);
router.get("/list", getStudentsList);
router.post("/", createStudent);
// ⭐ NEW: bulk upload students (CSV + Excel)
router.post("/bulk", upload.single("file"), bulkCreateStudents);

router.put("/:id", updateStudent);
router.delete("/:id", deleteStudent);

module.exports = router;
