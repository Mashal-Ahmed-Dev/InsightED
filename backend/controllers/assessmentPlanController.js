// backend/controllers/assessmentPlanController.js
const mongoose = require("mongoose");
const AssessmentPlan = require("../models/AssessmentPlan");
const Course = require("../models/Course");

function toObjectId(id) {
  if (!id) return null;
  if (id instanceof mongoose.Types.ObjectId) return id;
  try {
    return new mongoose.Types.ObjectId(id);
  } catch {
    return null;
  }
}

function sendError(res, statusCode, message, details) {
  return res.status(statusCode).json({
    ok: false,
    message,
    ...(details ? { details } : {}),
  });
}

/**
 * GET /api/courses/:id/assessment-plan
 *
 * Response:
 *  {
 *    ok: true,
 *    data: {
 *      courseId: "...",
 *      assessments: [
 *        { assessmentName, part, cloIds: [] }
 *      ]
 *    }
 *  }
 */
exports.getAssessmentPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const courseId = toObjectId(id);
    if (!courseId) {
      return sendError(res, 400, "Invalid course id");
    }

    const courseExists = await Course.exists({ _id: courseId });
    if (!courseExists) {
      return sendError(res, 404, "Course not found");
    }

    const plan = await AssessmentPlan.findOne({ courseId }).lean();

    if (!plan) {
      return res.json({
        ok: true,
        data: {
          courseId: id,
          assessments: [],
        },
      });
    }

    return res.json({
      ok: true,
      data: {
        courseId: String(plan.courseId),
        assessments: plan.assessments || [],
      },
    });
  } catch (err) {
    console.error("[ASSESSMENT PLAN] getAssessmentPlan error:", err);
    return sendError(
      res,
      500,
      "Failed to load assessment–CLO mapping for this course"
    );
  }
};

/**
 * POST /api/courses/:id/assessment-plan
 *
 * Body:
 *  {
 *    assessments: [
 *      {
 *        assessmentName: "Quiz1",
 *        part: "Theory",
 *        cloIds: ["CLO-1", "CLO-2"]
 *      },
 *      ...
 *    ]
 *  }
 */
exports.saveAssessmentPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const courseId = toObjectId(id);
    if (!courseId) {
      return sendError(res, 400, "Invalid course id");
    }

    const courseExists = await Course.exists({ _id: courseId });
    if (!courseExists) {
      return sendError(res, 404, "Course not found");
    }

    const { assessments } = req.body || {};
    if (!Array.isArray(assessments)) {
      return sendError(
        res,
        400,
        "Body must include 'assessments' as an array"
      );
    }

    const cleaned = assessments
      .map((a) => {
        const assessmentName = (a.assessmentName || "").toString().trim();
        const part = (a.part || "").toString().trim();
        if (!assessmentName || !part) return null;

        const cloIds = Array.isArray(a.cloIds)
          ? a.cloIds
              .map((c) => (c == null ? "" : String(c).trim()))
              .filter((c) => c.length > 0)
          : [];

        return {
          assessmentName,
          part,
          cloIds,
        };
      })
      .filter(Boolean);

    const saved = await AssessmentPlan.findOneAndUpdate(
      { courseId },
      {
        courseId,
        assessments: cleaned,
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    ).lean();

    return res.json({
      ok: true,
      data: {
        courseId: String(saved.courseId),
        assessments: saved.assessments || [],
      },
    });
  } catch (err) {
    console.error("[ASSESSMENT PLAN] saveAssessmentPlan error:", err);
    return sendError(
      res,
      500,
      "Failed to save assessment–CLO mapping for this course"
    );
  }
};
