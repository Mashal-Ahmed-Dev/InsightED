const express = require("express");
const router = express.Router();
const { body, param, query } = require("express-validator");

const {
  getDepartments,
  getGraduateAttributes,
  createGraduateAttribute,
  updateGraduateAttribute,
  deleteGraduateAttribute,
  getGAReport,
} = require("../controllers/graduateAttributeController");

const { requireAuth, requireRole } = require("../middleware/auth");
const { handleValidation } = require("../middleware/validate");

// GET /api/graduate-attributes/departments
router.get(
  "/departments",
  requireAuth,
  requireRole("admin"),
  getDepartments
);

// GET /api/graduate-attributes/report
router.get(
  "/report",
  requireAuth,
  requireRole("admin"),
  [query("department").isString().notEmpty()],
  handleValidation,
  getGAReport
);

// GET /api/graduate-attributes?department=<department>
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  [query("department").isString().notEmpty()],
  handleValidation,
  getGraduateAttributes
);

// POST /api/graduate-attributes
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  [
    body("department").isString().notEmpty(),
    body("graduateAttribute").isString().notEmpty().trim(),
    body("description").isString().notEmpty().isLength({ max: 1000 }),
    body("mappedPOs").isArray({ min: 1 }).withMessage("At least one Program Objective must be mapped"),
    body("mappedPOs.*").isMongoId(),
  ],
  handleValidation,
  createGraduateAttribute
);

// PUT /api/graduate-attributes/:id
router.put(
  "/:id",
  requireAuth,
  requireRole("admin"),
  [
    param("id").isMongoId(),
    body("graduateAttribute").optional().isString().notEmpty().trim(),
    body("description").optional().isString().isLength({ max: 1000 }),
    body("mappedPOs").optional().isArray({ min: 1 }).withMessage("At least one Program Objective must be mapped"),
    body("mappedPOs.*").optional().isMongoId(),
  ],
  handleValidation,
  updateGraduateAttribute
);

// DELETE /api/graduate-attributes/:id
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  [param("id").isMongoId()],
  handleValidation,
  deleteGraduateAttribute
);

module.exports = router;
