// backend/controllers/teacherReportsController.js

const mongoose = require("mongoose");
const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");
const CloScore = require("../models/CloScore");
const Course = require("../models/Course");

/**
 * GET /api/teacher/reports/obe/:courseId
 * Return CLO attainment for all students enrolled in a course
 */
exports.obeReport = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ message: "Invalid courseId" });
    }

    // Just confirm the course exists (no teacherId field in your schema)
    const course = await Course.findById(courseId)
      .select("code title description")
      .lean();

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Get all enrollments for this course
    const enrollments = await Enrollment.find({ courseId }).lean();

    if (!enrollments.length) {
      return res.json({
        courseId,
        courseCode: course.code,
        courseTitle: course.title,
        students: [],
      });
    }

    // Collect all userIds for students from enrollment.studentId
    const userIds = enrollments.map((e) => e.studentId);

    // Fetch student profile data (registrationNumber, name) via Student.userId
    const students = await Student.find({
      userId: { $in: userIds },
    })
      .select("userId registrationNumber name")
      .lean();

    const studentByUserId = new Map(
      students.map((s) => [s.userId.toString(), s])
    );

    // Fetch CLO scores for these students in this course
    const cloDocs = await CloScore.find({
      courseId,
      studentId: { $in: userIds },
    }).lean();

    const cloByStudentId = new Map(
      cloDocs.map((doc) => [doc.studentId.toString(), doc])
    );

    // Build response students list
    const resultStudents = enrollments.map((enr) => {
      const userIdStr = enr.studentId.toString();

      const s = studentByUserId.get(userIdStr);
      const cloDoc = cloByStudentId.get(userIdStr);

      const cloScores =
        cloDoc?.cloScores?.map((c) => ({
          cloCode: c.cloCode,
          score: c.score ?? 0,
          achieved: (c.score ?? 0) >= 50,
        })) ?? [];

      return {
        studentId: enr.studentId,
        registrationNumber: s?.registrationNumber || "—",
        name: s?.name || "Unknown",
        cloScores,
      };
    });

    return res.json({
      courseId,
      courseCode: course.code,
      courseTitle: course.title,
      students: resultStudents,
    });
  } catch (err) {
    console.error("OBE report fetch error:", err);
    return res.status(500).json({ message: "Failed to load OBE Report" });
  }
};
