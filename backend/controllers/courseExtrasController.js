const mongoose = require("mongoose");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const AssessmentScore = require("../models/AssessmentScore");
const Student = require("../models/Student");

let recalculateCloScores;
try {
  ({ recalculateCloScores } = require("../services/cloScoreService"));
  console.log("[COURSE EXTRAS] CLO score service loaded");
} catch (e) {
  console.warn("[COURSE EXTRAS] CLO score service not available:", e.message);
}

// ----- Helpers -----

function theoryAssessmentTypes() {
  return [
    "Quiz1",
    "Quiz2",
    "Quiz3",
    "Quiz4",
    "Assignment1",
    "Assignment2",
    "Assignment3",
    "Assignment4",
    "Midterm",
    "Final",
  ];
}

function labAssessmentTypes() {
  return [
    "LabAssignment1",
    "LabAssignment2",
    "LabAssignment3",
    "LabAssignment4",
    "LabMidterm",
    "LabFinal",
  ];
}

function validateMarksPayload(body) {
  const errors = [];
  const { courseId, assessmentName, part, totalMarks, cloIds, rows } = body || {};

  if (!courseId) errors.push("courseId required");
  if (!assessmentName) errors.push("assessmentName required");
  if (!part || !["Theory", "Lab"].includes(part))
    errors.push("part must be Theory or Lab");

  const tm = Number(totalMarks);
  if (!Number.isFinite(tm) || tm <= 0)
    errors.push("totalMarks must be > 0");

  if (!Array.isArray(cloIds) || cloIds.length === 0)
    errors.push("At least one CLO must be selected");

  if (!Array.isArray(rows) || rows.length === 0)
    errors.push("rows must be a non-empty array");

  for (let i = 0; i < (rows || []).length; i++) {
    const r = rows[i];
    const m = Number(r.mark);
    if (!r.studentId) errors.push(`Row ${i + 1}: studentId missing`);
    if (!Number.isFinite(m)) errors.push(`Row ${i + 1}: mark must be numeric`);
    if (m < 0) errors.push(`Row ${i + 1}: mark cannot be negative`);
    if (Number.isFinite(tm) && m > tm)
      errors.push(`Row ${i + 1}: mark exceeds totalMarks`);
  }

  return errors;
}

// ----- Controllers -----

// GET /api/courses/:courseId/students
async function courseStudents(req, res) {
  try {
    const { courseId } = req.params;
    const { assessmentName } = req.query;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid course ID" });
    }

    // Enrollment.studentId -> User _id
    const enrolls = await Enrollment.find({ courseId })
      .populate({
        path: "studentId", // ref: User
        select: "name username userId", // userId is CNIC string
      })
      .lean();

    if (!enrolls.length) {
      return res
        .status(400)
        .json({ ok: false, message: "No students enrolled in this course" });
    }

    // Collect User _ids from enrollments (these are referenced by Student.userId)
    const userObjectIds = enrolls
      .map((e) => e.studentId?._id)
      .filter((id) => id);

    // Fetch Student docs using userId (ref to User _id)
    const students = await Student.find({ userId: { $in: userObjectIds } })
      .select("registrationNumber userId")
      .lean();

    const regMap = {};
    students.forEach((s) => {
      regMap[String(s.userId)] = s.registrationNumber;
    });

    // If assessmentName is given, load existing marks & metadata
    let existingMarks = {};
    let assessmentData = null;

    if (assessmentName) {
      const sample = await AssessmentScore.findOne({
        courseId,
        assessmentName,
      })
        .select("totalMarks cloIds")
        .lean();

      if (sample) {
        const scores = await AssessmentScore.find({
          courseId,
          assessmentName,
        })
          .select("studentId score")
          .lean();

        scores.forEach((sc) => {
          existingMarks[String(sc.studentId)] = sc.score;
        });

        assessmentData = {
          totalMarks: sample.totalMarks,
          cloIds: sample.cloIds || [],
        };
      }
    }

    const rows = enrolls
      .map((e) => {
        const user = e.studentId;
        if (!user) return null;
        const userIdStr = String(user._id);
        return {
          studentId: user._id,               // used by frontend & AssessmentScore.studentId
          name: user.name,
          // "userId" here is what the UI shows as "Reg No" (we put registrationNumber)
          userId: regMap[userIdStr] || "",
          mark: existingMarks[userIdStr] ?? "",
        };
      })
      .filter(Boolean);

    const response = { ok: true, data: rows };
    if (assessmentData) response.assessmentData = assessmentData;

    return res.json(response);
  } catch (e) {
    console.error("courseStudents error:", e);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to fetch course students" });
  }
}

// GET /api/courses/:courseId/assessment-types?part=Theory|Lab
async function assessmentTypes(req, res) {
  try {
    const { courseId } = req.params;
    const { part = "Theory" } = req.query;

    if (!courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId required" });
    }

    const courseExists = await Course.exists({ _id: courseId });
    if (!courseExists) {
      return res
        .status(404)
        .json({ ok: false, message: "Course not found" });
    }

    const types =
      part === "Lab" ? labAssessmentTypes() : theoryAssessmentTypes();

    return res.json({ ok: true, data: types });
  } catch (e) {
    console.error("assessmentTypes error:", e);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to fetch assessment types" });
  }
}

// GET /api/assessments/marks/template?courseId=...&assessmentName=...&totalMarks=...
async function template(req, res) {
  try {
    const { courseId, assessmentName = "", totalMarks = 100 } = req.query;

    if (!courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId required" });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid course ID" });
    }

    const enrolls = await Enrollment.find({ courseId })
      .populate({
        path: "studentId",
        select: "name username userId",
      })
      .lean();

    if (!enrolls.length) {
      return res
        .status(400)
        .json({ ok: false, message: "No students enrolled in this course" });
    }

    const userObjectIds = enrolls
      .map((e) => e.studentId?._id)
      .filter((id) => id);

    const students = await Student.find({ userId: { $in: userObjectIds } })
      .select("registrationNumber userId")
      .lean();

    const regMap = {};
    students.forEach((s) => {
      regMap[String(s.userId)] = s.registrationNumber;
    });

    const header = "RegistrationNumber,Name,Mark";
    const lines = [header];

    enrolls.forEach((e) => {
      const user = e.studentId;
      if (!user) return;
      const reg = (regMap[String(user._id)] || "").replace(/,/g, " ");
      const name = (user.name || "").replace(/,/g, " ");
      lines.push(`${reg},${name},`);
    });

    const csv = lines.join("\n");
    const filename = "template_" + (assessmentName || "assessment") + ".csv";

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    return res.send(csv);
  } catch (e) {
    console.error("template error:", e);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to generate template" });
  }
}

// POST /api/assessments/marks
async function submitMarks(req, res) {
  try {
    const errors = validateMarksPayload(req.body);
    if (errors.length) {
      return res
        .status(400)
        .json({ ok: false, message: errors[0], errors });
    }

    const { courseId, assessmentName, part, totalMarks, cloIds, rows } =
      req.body;

    const enrolled = await Enrollment.find({ courseId }).select("studentId");
    const enrolledSet = new Set(enrolled.map((e) => String(e.studentId)));

    for (const r of rows) {
      if (!enrolledSet.has(String(r.studentId))) {
        return res.status(400).json({
          ok: false,
          message: `Student not enrolled in course: ${r.studentId}`,
        });
      }
    }

    const tm = Number(totalMarks);

    for (const r of rows) {
      await AssessmentScore.findOneAndUpdate(
        {
          courseId,
          assessmentName,
          studentId: r.studentId,
        },
        {
          $set: {
            score: Number(r.mark),
            totalMarks: tm,
            cloIds: cloIds,
            part: part,
          },
        },
        { upsert: true }
      );
    }

    if (typeof recalculateCloScores === "function") {
      try {
        const uniqueStudentIds = Array.from(
          new Set((rows || []).map((r) => String(r.studentId)))
        );
        for (const sid of uniqueStudentIds) {
          await recalculateCloScores(sid, courseId);
        }
      } catch (cloErr) {
        console.error("submitMarks CLO recalculation error:", cloErr);
      }
    }

    return res.json({ ok: true, message: "Marks saved successfully" });
  } catch (e) {
    console.error("submitMarks error:", e);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to submit marks" });
  }
}

// POST /api/assessments/marks/bulk
async function submitMarksBulk(req, res) {
  try {
    const errors = validateMarksPayload(req.body);
    if (errors.length) {
      return res
        .status(400)
        .json({ ok: false, message: errors[0], errors });
    }

    const { courseId, assessmentName, part, totalMarks, cloIds, rows } =
      req.body;

    const tm = Number(totalMarks);

    for (const r of rows) {
      await AssessmentScore.findOneAndUpdate(
        {
          courseId,
          assessmentName,
          studentId: r.studentId,
        },
        {
          $set: {
            score: Number(r.mark),
            totalMarks: tm,
            cloIds: cloIds,
            part: part,
          },
        },
        { upsert: true }
      );
    }

    if (typeof recalculateCloScores === "function") {
      try {
        const uniqueStudentIds = Array.from(
          new Set((rows || []).map((r) => String(r.studentId)))
        );
        for (const sid of uniqueStudentIds) {
          await recalculateCloScores(sid, courseId);
        }
      } catch (cloErr) {
        console.error("submitMarksBulk CLO recalculation error:", cloErr);
      }
    }

    return res.json({
      ok: true,
      message: "Bulk marks saved",
      data: { count: rows.length },
    });
  } catch (e) {
    console.error("submitMarksBulk error:", e);
    return res.status(500).json({
      ok: false,
      message: "Failed to submit bulk marks",
    });
  }
}

// Optional helper if you wire it later
async function getAssessmentSummary(req, res) {
  try {
    const { courseId } = req.params;

    if (!courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId required" });
    }

    const scores = await AssessmentScore.find({ courseId }).lean();
    const summaryMap = {};

    for (const s of scores) {
      const key = s.assessmentName;
      if (!summaryMap[key]) {
        summaryMap[key] = {
          _id: s.assessmentName,
          assessmentName: s.assessmentName,
          totalMarks: s.totalMarks,
          cloIds: s.cloIds || [],
          part: s.part || "Theory",
        };
      }
    }

    const summary = Object.values(summaryMap);
    return res.json({ ok: true, data: summary });
  } catch (e) {
    console.error("getAssessmentSummary error:", e);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to fetch assessment summary" });
  }
}

module.exports = {
  courseStudents,
  assessmentTypes,
  template,
  submitMarks,
  submitMarksBulk,
  getAssessmentSummary,
};
