// backend/controllers/reportController.js
const mongoose = require("mongoose");
const CloScore = require("../models/CloScore");

/**
 * GET /api/teacher/reports/clo-scores?courseId=...
 *
 * Returns flattened CLO scores for a course for all its students.
 * Used by the teacher "CLO-wise Report" page.
 *
 * At this point, the route is protected by requireAuth in routes/teacherReportRoutes.js,
 * so only logged-in users can call it. We do NOT enforce any role check here
 * to avoid 403 issues while you are developing your FYP.
 */
exports.courseCloScores = async (req, res) => {
  try {
    const { courseId } = req.query;
    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        ok: false,
        message: "courseId is required and must be a valid ObjectId",
      });
    }

    // Read CloScore docs for this course
    const docs = await CloScore.find({ courseId })
      .select("studentId courseId cloScores")
      .lean();

    const rows = [];

    for (const doc of docs) {
      const studentId = doc.studentId;
      const cId = doc.courseId;

      for (const item of doc.cloScores || []) {
        rows.push({
          studentId,
          courseId: cId,
          cloId: item.cloId,
          cloCode: item.cloCode,
          part: item.part,
          // item.score is already 0–100 percent
          score:
            typeof item.score === "number" && Number.isFinite(item.score)
              ? item.score
              : null,
        });
      }
    }

    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("courseCloScores error:", err);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch CLO scores",
    });
  }
};
