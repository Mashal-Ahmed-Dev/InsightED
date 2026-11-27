// backend/routes/assessmentComponentRoutes.js
const express = require("express");
const ctrl = require("../controllers/assessmentComponentController");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// Apply auth middleware to all routes
router.use(requireAuth);

// Allow teachers to manage assessment components
router.get("/", requireRole('admin', 'teacher'), ctrl.list);
router.post("/", requireRole('admin', 'teacher'), ctrl.create);
router.put("/:id", requireRole('admin', 'teacher'), ctrl.update);
router.delete("/:id", requireRole('admin', 'teacher'), ctrl.remove);

// preset bootstrap: { courseId, preset: "standard" | "lab" }
router.post("/bootstrap", requireRole('admin', 'teacher'), ctrl.bootstrapDefaults);

module.exports = router;

