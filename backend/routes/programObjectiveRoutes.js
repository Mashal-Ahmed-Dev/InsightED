const express = require("express");
const router = express.Router();
const { body, param } = require("express-validator");

const {
  getDepartments,
  getProgramObjectives,
  createProgramObjective,
  updateProgramObjective,
  deleteProgramObjective,
  getPOReport,
} = require("../controllers/programObjectiveController");

const { requireAuth, requireRole } = require("../middleware/auth");
const { handleValidation } = require("../middleware/validate");

// GET /api/program-objectives/departments
router.get(
  "/departments",
  requireAuth,
  requireRole("admin"),
  getDepartments
);

// GET /api/program-objectives/report
router.get(
  "/report",
  requireAuth,
  requireRole("admin"),
  getPOReport
);

// GET /api/program-objectives/:department
router.get(
  "/:department",
  requireAuth,
  requireRole("admin"),
  [param("department").isString().notEmpty()],
  handleValidation,
  getProgramObjectives
);

// POST /api/program-objectives
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  [
    body("poId").isString().matches(/^PO-\d{2}$/),
    body("department").isString().notEmpty(),
    body("description").isString().notEmpty().isLength({ max: 1000 }),
  ],
  handleValidation,
  createProgramObjective
);

// PUT /api/program-objectives/:poId
router.put(
  "/:poId",
  requireAuth,
  requireRole("admin"),
  [
    param("poId").isString().matches(/^PO-\d{2}$/),
    body("newPoId").optional().isString().matches(/^PO-\d{2}$/),
    body("description").optional().isString().isLength({ max: 1000 }),
    body("department").optional().isString().notEmpty(),
  ],
  handleValidation,
  updateProgramObjective
);

// DELETE /api/program-objectives/:poId
router.delete(
  "/:poId",
  requireAuth,
  requireRole("admin"),
  [param("poId").isString().matches(/^PO-\d{2}$/)],
  handleValidation,
  deleteProgramObjective
);

module.exports = router;
