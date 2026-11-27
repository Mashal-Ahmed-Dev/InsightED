const express = require("express");
const router = express.Router();
const { body, param, query } = require("express-validator");

const { requireAuth, requireRole } = require("../middleware/auth");
const { handleValidation } = require("../middleware/validate");
const Program = require("../models/Program");


const {
  getPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
  getDepartments,
} = require("../controllers/programController");

// GET /api/programs
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  [
    query("search").optional().isString(),
  ],
  handleValidation,
  getPrograms
);

// POST /api/programs
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  [
    body("programId").isString().notEmpty().trim(),
    body("programName").isString().notEmpty().trim(),
    body("department").isString().notEmpty(),
    body("level").isIn(["Undergraduate", "Master", "PhD"]),
    body("status").optional().isIn(["Active", "Inactive"]),
    body("startingYear").isInt({ min: 1900, max: new Date().getFullYear() + 10 }),
    body("semester").isIn(["Fall", "Spring"]),
  ],
  handleValidation,
  createProgram
);

// PUT /api/programs/:id
router.put(
  "/:id",
  requireAuth,
  requireRole("admin"),
  [
    param("id").isMongoId(),
    body("programId").optional().isString().trim(),
    body("programName").optional().isString().trim(),
    body("department").optional().isString(),
    body("level").optional().isIn(["Undergraduate", "Master", "PhD"]),
    body("status").optional().isIn(["Active", "Inactive"]),
    body("startingYear").optional().isInt({ min: 1900, max: new Date().getFullYear() + 10 }),
    body("semester").optional().isIn(["Fall", "Spring"]),
  ],
  handleValidation,
  updateProgram
);

// DELETE /api/programs/:id
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  [param("id").isMongoId()],
  handleValidation,
  deleteProgram
);

// // GET /api/programs/dropdown - return program dropdown data
// router.get("/dropdown", requireAuth, requireRole("admin"), async (req, res) => {
//   try {
//     const programs = await Program.find({}, "programId programName");
//     res.json(
//       programs.map((p) => ({
//         value: p._id,
//         label: `${p.programId} - ${p.programName}`,
//       }))
//     );
//   } catch (error) {
//     res.status(500).json({ error: "Internal server error" });
//   }
// });

router.get("/dropdown", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const programs = await Program.find(
      { status: "Active" },
      "programId programName department"
    );
    res.json(
      programs.map((p) => ({
        id: p._id,
        programId: p.programId,
        programName: p.programName,
        department: p.department,
        label: `${p.programId} - ${p.programName}`,
        value: p.programName, // Use name as value for compatibility with backend controller
      }))
    );
  } catch (error) {
    console.error("Dropdown error:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/programs/departments - fetch distinct departments
router.get("/departments", requireAuth, requireRole("admin"), getDepartments);

module.exports = router;
