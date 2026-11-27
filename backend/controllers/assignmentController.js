const CourseAssignment = require("../models/CourseAssignment");

exports.assignInstructor = async (req, res) => {
  try {
    const { courseId, teacherId } = req.body;
    const existing = await CourseAssignment.findOne({ courseId, teacherId });
    if (existing) return res.json({ ok: false, message: "Already assigned" });

    const data = await CourseAssignment.create({ courseId, teacherId });
    res.status(201).json({ ok: true, message: "Instructor assigned", data });
  } catch {
    res.status(400).json({ ok: false, message: "Assignment failed" });
  }
};

exports.listAssignments = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [assignments, total] = await Promise.all([
      CourseAssignment.find()
        .populate("courseId", "title code")
        .populate("teacherId", "name username")
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CourseAssignment.countDocuments(),
    ]);

    res.json({
      ok: true,
      data: assignments,
      pagination: {
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        limit: limitNum,
      },
    });
  } catch (error) {
    console.error("listAssignments error:", error);
    res.status(500).json({ ok: false, message: "Failed to load assignments" });
  }
};
