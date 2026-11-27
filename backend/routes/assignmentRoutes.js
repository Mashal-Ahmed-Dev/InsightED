// backend/routes/assignmentRoutes.js
const express = require("express");
const router = express.Router();
const Assignment = require("../models/Assignment");
const Course = require("../models/Course");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

// Enable auth for admin-only access
router.use(requireAuth);
router.use(requireRole("admin"));

// GET all assignments
router.get("/", async (req, res) => {
  try {
    const assignments = await Assignment.find()
      .populate("course", "title code")
      .populate("teacher", "name username");
    res.json({ ok: true, data: assignments });
  } catch (e) {
    console.error("Error fetching assignments:", e);
    res.status(500).json({ ok: false, message: "Failed to fetch assignments" });
  }
});

// POST create new assignment (assign teacher to course)
router.post("/", async (req, res) => {
  try {
    const { courseId, teacherId } = req.body;
    if (!courseId || !teacherId) {
      return res.status(400).json({ ok: false, message: "Missing fields" });
    }

    const course = await Course.findById(courseId);
    const teacher = await User.findById(teacherId);

    if (!course || !teacher) {
      return res.status(404).json({ ok: false, message: "Course or teacher not found" });
    }

    const existing = await Assignment.findOne({ course: courseId });
    if (existing) {
      existing.teacher = teacherId;
      await existing.save();
      return res.json({ ok: true, message: "Assignment updated", data: existing });
    }

    const newAssign = new Assignment({ course: courseId, teacher: teacherId });
    await newAssign.save();

    res.json({ ok: true, message: "Instructor assigned", data: newAssign });
  } catch (e) {
    console.error("Error saving assignment:", e);
    res.status(500).json({ ok: false, message: "Failed to save assignment" });
  }
});

// DELETE unassign instructor from course
router.delete("/", async (req, res) => {
  try {
    const { courseId, teacherId } = req.body;
    if (!courseId || !teacherId) {
      return res.status(400).json({ ok: false, message: "Missing fields" });
    }

    const assignment = await Assignment.findOneAndDelete({ course: courseId, teacher: teacherId });
    if (!assignment) {
      return res.status(404).json({ ok: false, message: "Assignment not found" });
    }

    res.json({ ok: true, message: "Instructor unassigned" });
  } catch (e) {
    console.error("Error deleting assignment:", e);
    res.status(500).json({ ok: false, message: "Failed to unassign instructor" });
  }
});

module.exports = router;

