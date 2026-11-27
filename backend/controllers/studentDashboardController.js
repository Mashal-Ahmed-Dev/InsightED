// // backend/controllers/studentDashboardController.js
// const mongoose = require("mongoose");
// const User = require("../models/User");
// const Enrollment = require("../models/Enrollment");
// const Course = require("../models/Course");
// const Attendance = require("../models/Attendance");
// const AssessmentScore = require("../models/AssessmentScore");
// const CourseClo = require("../models/CourseClo");
// const CloScore = require("../models/CloScore");


// // Helper: get the logged-in user's ObjectId (Mongo _id)
// async function getUserObjectId(req) {
//   // JWT payload in authRoutes uses { id: user._id, role: user.role }
//   if (req.user?._id) return req.user._id;
//   if (req.user?.id) return req.user.id;

//   // Fallback if someone later changes token to contain userId string (CNIC)
//   if (req.user?.userId) {
//     const u = await User.findOne({ userId: req.user.userId }).select("_id");
//     return u?._id;
//   }

//   return null;
// }

// /**
//  * GET /api/students/me/courses?category=All|Theory|Lab
//  * Returns ONLY the courses where the logged-in student is enrolled.
//  */
// exports.myCourses = async (req, res) => {
//   try {
//     const userId = await getUserObjectId(req);
//     if (!userId) {
//       return res.status(401).json({ ok: false, message: "Unauthorized" });
//     }

//     const { category = "All" } = req.query;

//     // Find all enrollments for this student
//     const enrollments = await Enrollment.find({ studentId: userId })
//       .select("courseId")
//       .lean();

//     const courseIds = enrollments.map((e) => e.courseId);
//     if (courseIds.length === 0) {
//       return res.json({ ok: true, data: [] });
//     }

//     const filter = { _id: { $in: courseIds } };
//     if (category !== "All") {
//       filter.courseType = category; // "Theory" or "Lab"
//     }

//     const courses = await Course.find(filter).sort({ code: 1 }).lean();

//     return res.json({ ok: true, data: courses });
//   } catch (e) {
//     console.error("studentDashboard.myCourses error:", e);
//     res.status(500).json({
//       ok: false,
//       message: "Failed to fetch enrolled courses",
//     });
//   }
// };

// /**
//  * GET /api/students/me/courses/:courseId/attendance
//  * Shows attendance for THIS student in THAT course.
//  */
// exports.myAttendanceForCourse = async (req, res) => {
//   try {
//     const userId = await getUserObjectId(req);
//     if (!userId) {
//       return res.status(401).json({ ok: false, message: "Unauthorized" });
//     }

//     const { courseId } = req.params;
//     if (!mongoose.Types.ObjectId.isValid(courseId)) {
//       return res.status(400).json({ ok: false, message: "Invalid courseId" });
//     }

//     // Check the student is actually enrolled in this course
//     const isEnrolled = await Enrollment.exists({
//       studentId: userId,
//       courseId,
//     });
//     if (!isEnrolled) {
//       return res.status(403).json({
//         ok: false,
//         message: "You are not enrolled in this course",
//       });
//     }

//     // Get all attendance sheets for this course
//     const sheets = await Attendance.find({ courseId })
//       .sort({ date: 1 })
//       .lean();

//     const records = [];
//     const summary = {
//       totalClasses: 0,
//       present: 0,
//       absent: 0,
//       late: 0,
//       excused: 0,
//     };

//     for (const sheet of sheets) {
//       const row = sheet.rows.find(
//         (r) => r.studentId.toString() === userId.toString()
//       );
//       if (!row) continue; // no record for this student that day

//       summary.totalClasses += 1;
//       if (row.status === "present") summary.present += 1;
//       else if (row.status === "absent") summary.absent += 1;
//       else if (row.status === "late") summary.late += 1;
//       else if (row.status === "excused") summary.excused += 1;

//       records.push({
//         date: sheet.date,
//         status: row.status,
//         note: row.note || "",
//       });
//     }

//     return res.json({
//       ok: true,
//       data: {
//         summary,
//         records,
//       },
//     });
//   } catch (e) {
//     console.error("studentDashboard.myAttendanceForCourse error:", e);
//     res.status(500).json({
//       ok: false,
//       message: "Failed to fetch attendance",
//     });
//   }
// };

// /**
//  * GET /api/students/me/courses/:courseId/marks
//  * Returns all assessment scores for THIS student in THAT course.
//  *
//  * Uses ONLY AssessmentScore fields:
//  * - courseId, studentId, assessmentName, score, totalMarks, cloIds, part
//  */
// exports.myMarksForCourse = async (req, res) => {
//   try {
//     const userId = await getUserObjectId(req);
//     if (!userId) {
//       return res.status(401).json({ ok: false, message: "Unauthorized" });
//     }

//     const { courseId } = req.params;
//     if (!mongoose.Types.ObjectId.isValid(courseId)) {
//       return res.status(400).json({ ok: false, message: "Invalid courseId" });
//     }

//     // Ensure student is enrolled
//     const isEnrolled = await Enrollment.exists({
//       studentId: userId,
//       courseId,
//     });
//     if (!isEnrolled) {
//       return res.status(403).json({
//         ok: false,
//         message: "You are not enrolled in this course",
//       });
//     }

//     // Get all scores for this student + course
//     const scores = await AssessmentScore.find({
//       courseId,
//       studentId: userId,
//     }).lean();

//     let totalScore = 0;
//     let totalMax = 0;

//     const rows = scores.map((s) => {
//       const max = s.totalMarks || 0;
//       let percent = null;

//       if (max > 0) {
//         percent = (s.score / max) * 100;
//       }

//       totalScore += s.score || 0;
//       totalMax += max;

//       return {
//         _id: s._id,
//         componentName: s.assessmentName,
//         weight: max,     // keeping shape for frontend compatibility
//         maxScore: max,
//         score: s.score,
//         percent: percent != null ? Number(percent.toFixed(2)) : null,
//         part: s.part,
//         cloIds: s.cloIds || [], // expose cloIds here too (useful for frontends)
//       };
//     });

//     const overallPercent =
//       totalMax > 0
//         ? Number(((totalScore / totalMax) * 100).toFixed(2))
//         : null;

//     return res.json({
//       ok: true,
//       data: {
//         rows,
//         summary: {
//           totalWeightedScore: Number(totalScore.toFixed(2)),
//           totalWeight: totalMax,
//           overallPercent,
//         },
//       },
//     });
//   } catch (e) {
//     console.error("studentDashboard.myMarksForCourse error:", e);
//     res.status(500).json({
//       ok: false,
//       message: "Failed to fetch marks",
//     });
//   }
// };

// /**
//  * GET /api/students/me/courses/:courseId/obe
//  * OBE-style CLO attainment report for THIS student in THAT course.
//  *
//  * Uses ONLY:
//  * - AssessmentScore (score, totalMarks, cloIds, assessmentName)
//  * - CourseClo (CLO definitions)
//  *
//  * No AssessmentComponent / componentId usage.
//  *
//  * ✅ Also includes for each CLO:
//  *   - assessments: [ "Quiz 1", "Assignment 2", ... ]  (unique, mapped to that CLO)
//  */
// exports.myObeReportForCourse = async (req, res) => {
//   try {
//     const userId = await getUserObjectId(req);
//     if (!userId) {
//       return res.status(401).json({ ok: false, message: "Unauthorized" });
//     }

//     const { courseId } = req.params;
//     if (!mongoose.Types.ObjectId.isValid(courseId)) {
//       return res.status(400).json({ ok: false, message: "Invalid courseId" });
//     }

//     // Ensure student is enrolled
//     const isEnrolled = await Enrollment.exists({
//       studentId: userId,
//       courseId,
//     });
//     if (!isEnrolled) {
//       return res.status(403).json({
//         ok: false,
//         message: "You are not enrolled in this course",
//       });
//     }

//     // 1) Get this student's scores in this course
//     const scores = await AssessmentScore.find({
//       courseId,
//       studentId: userId,
//     }).lean();

//     // If there are no scores, early return with empty CLOs
//     if (!scores.length) {
//       return res.json({
//         ok: true,
//         data: {
//           courseId,
//           clos: [],
//           overallCoursePercent: null,
//         },
//       });
//     }

//     // 2) Get CLO definitions for the course (theory + lab)
//     const courseClo = await CourseClo.findOne({ courseId }).lean();
//     if (!courseClo) {
//       return res.json({
//         ok: true,
//         data: {
//           courseId,
//           clos: [],
//           overallCoursePercent: null,
//         },
//       });
//     }

//     // Helper: map CLO ID -> { definition, totalMarks, obtainedMarks, assessmentNames:Set }
//     const cloMap = new Map();

//     const registerClo = (clo) => {
//       if (!cloMap.has(clo.cloId)) {
//         cloMap.set(clo.cloId, {
//           definition: clo,
//           totalMarks: 0,      // total possible marks contributing to this CLO
//           obtainedMarks: 0,   // student’s obtained marks (scaled) for this CLO
//           assessmentNames: new Set(), // <-- NEW: mapped assessments for this CLO
//         });
//       }
//     };

//     for (const clo of courseClo.theoryClos || []) registerClo(clo);
//     for (const clo of courseClo.labClos || []) registerClo(clo);

//     // 3) Distribute each assessment's marks across its mapped CLOs
//     //
//     // Logic:
//     //  - Use totalMarks as the "weight" of the assessment.
//     //  - If an assessment is mapped to multiple CLOs, split its marks equally between them.
//     //  - attained contribution for CLO = (score/totalMarks) * perCloMarks.
//     //  - also record assessmentName under each mapped CLO.
//     for (const s of scores) {
//       const cloIds = s.cloIds || [];
//       const max = s.totalMarks || 0;
//       const obtained = s.score || 0;
//       const assessmentName = s.assessmentName;

//       if (!max || cloIds.length === 0) continue;

//       const perCloMarks = max / cloIds.length;
//       const ratio = obtained / max; // 0–1 (or >1 if bad data)

//       for (const cloId of cloIds) {
//         const entry = cloMap.get(cloId);
//         if (!entry) continue; // CLO referenced in score but not defined in CourseClo

//         entry.totalMarks += perCloMarks;
//         entry.obtainedMarks += ratio * perCloMarks;

//         // Track assessment name for this CLO
//         if (assessmentName) {
//           entry.assessmentNames.add(assessmentName);
//         }
//       }
//     }

//     // 4) Build result array with percentages + qualitative labels
//     const closResults = [];
//     let sumPercents = 0;
//     let countPercents = 0;

//     const classifyAttainment = (p) => {
//       if (p == null) return "No Data";
//       if (p >= 85) return "Excellent";
//       if (p >= 70) return "Good";
//       if (p >= 60) return "Satisfactory";
//       return "Needs Improvement";
//     };

//     for (const [cloId, entry] of cloMap.entries()) {
//       const def = entry.definition;
//       let attainmentPercent = null;

//       if (entry.totalMarks > 0) {
//         attainmentPercent = Number(
//           ((entry.obtainedMarks / entry.totalMarks) * 100).toFixed(2)
//         );
//         sumPercents += attainmentPercent;
//         countPercents += 1;
//       }

//       closResults.push({
//         cloId,
//         description: def.description,
//         bloom: def.bloom,
//         graduateAttributes: def.graduateAttributes,
//         attainmentPercent,
//         level: classifyAttainment(attainmentPercent),
//         //  New field: unique assessment names mapped to this CLO
//         assessments: Array.from(entry.assessmentNames),
//       });
//     }

//     // Sort CLOs by ID for stable display (CLO-1, CLO-2, ...)
//     closResults.sort((a, b) => {
//       const aNum = parseInt(String(a.cloId).match(/\d+/)?.[0] || "0", 10);
//       const bNum = parseInt(String(b.cloId).match(/\d+/)?.[0] || "0", 10);
//       return aNum - bNum;
//     });

//     const overallCoursePercent =
//       countPercents > 0
//         ? Number((sumPercents / countPercents).toFixed(2))
//         : null;

//     return res.json({
//       ok: true,
//       data: {
//         courseId,
//         clos: closResults,
//         overallCoursePercent,
//       },
//     });
//   } catch (e) {
//     console.error("studentDashboard.myObeReportForCourse error:", e);
//     res.status(500).json({
//       ok: false,
//       message: "Failed to fetch OBE report",
//     });
//   }
// };
// /**
//  * GET /students/me/courses/:courseId/predictions
//  *
//  * Returns CLO-level ML predictions + interventions for THIS student in THAT course.
//  * Source: CloScore collection (written by cloScoreService.recalculateCloScores)
//  *
//  * Behavior:
//  *  - If there is no CloScore doc → no scores yet → no predictions
//  *  - If cloScores exist but mlPrediction is null for all CLOs → also treated as "no predictions yet"
//  */
// exports.myCloPredictionsForCourse = async (req, res) => {
//   try {
//     const userId = await getUserObjectId(req);
//     if (!userId) {
//       return res.status(401).json({ ok: false, message: "Unauthorized" });
//     }

//     const { courseId } = req.params;
//     if (!mongoose.Types.ObjectId.isValid(courseId)) {
//       return res.status(400).json({ ok: false, message: "Invalid courseId" });
//     }

//     // Ensure student is enrolled in this course
//     const isEnrolled = await Enrollment.exists({
//       studentId: userId,
//       courseId,
//     });
//     if (!isEnrolled) {
//       return res.status(403).json({
//         ok: false,
//         message: "You are not enrolled in this course",
//       });
//     }

//     // Read CLO scores + predictions for this student & course
//     const cloDoc = await CloScore.findOne({
//       studentId: userId,
//       courseId,
//     }).lean();

//     if (!cloDoc || !Array.isArray(cloDoc.cloScores) || cloDoc.cloScores.length === 0) {
//       // No CLO score record yet → no assessments / no recalculation done
//       return res.json({
//         ok: true,
//         data: {
//           courseId,
//           clos: [],
//           summary: {
//             hasAnyPrediction: false,
//             totalClos: 0,
//             totalWithPrediction: 0,
//             avgProbability: null,
//           },
//           message:
//             "No predictions available yet. Predictions will appear once marks exist for at least one assessment mapped to this course CLOs.",
//         },
//       });
//     }

//     // Map and normalize response for frontend
//     const clos = cloDoc.cloScores.map((item) => {
//       const ml = item.mlPrediction || null;
//       const hasPrediction =
//         !!ml && typeof ml.probability === "number" && !Number.isNaN(ml.probability);

//       return {
//         cloId: item.cloId,
//         cloCode: item.cloCode,
//         description: item.description,
//         bloom: item.bloom,
//         graduateAttributes: item.graduateAttributes || [],
//         part: item.part,
//         score: typeof item.score === "number" ? item.score : null,
//         hasPrediction,
//         mlPrediction: ml,
//       };
//     });

//     const totalClos = clos.length;
//     const withPred = clos.filter((c) => c.hasPrediction);
//     const totalWithPrediction = withPred.length;

//     const avgProbability =
//       totalWithPrediction > 0
//         ? Number(
//           (
//             withPred.reduce(
//               (sum, c) => sum + (c.mlPrediction?.probability || 0),
//               0
//             ) / totalWithPrediction
//           ).toFixed(3)
//         )
//         : null;

//     return res.json({
//       ok: true,
//       data: {
//         courseId,
//         clos,
//         summary: {
//           hasAnyPrediction: totalWithPrediction > 0,
//           totalClos,
//           totalWithPrediction,
//           avgProbability,
//         },
//       },
//     });
//   } catch (e) {
//     console.error("studentDashboard.myCloPredictionsForCourse error:", e);
//     res.status(500).json({
//       ok: false,
//       message: "Failed to fetch CLO predictions",
//     });
//   }
// };

const mongoose = require("mongoose");
const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const Attendance = require("../models/Attendance");
const AssessmentScore = require("../models/AssessmentScore");
const CourseClo = require("../models/CourseClo");
const CloScore = require("../models/CloScore");

// Helper: get the logged-in user's ObjectId (Mongo _id)
async function getUserObjectId(req) {
  // JWT payload in authRoutes uses { id: user._id, role: user.role }
  if (req.user?._id) return req.user._id;
  if (req.user?.id) return req.user.id;

  // Fallback if someone later changes token to contain userId string (CNIC)
  if (req.user?.userId) {
    const u = await User.findOne({ userId: req.user.userId }).select("_id");
    return u?._id;
  }

  return null;
}

/**
 * GET /api/students/me/courses?category=All|Theory|Lab
 * Returns ONLY the courses where the logged-in student is enrolled.
 */
exports.myCourses = async (req, res) => {
  try {
    const userId = await getUserObjectId(req);
    if (!userId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { category = "All" } = req.query;

    // Find all enrollments for this student
    const enrollments = await Enrollment.find({ studentId: userId })
      .select("courseId")
      .lean();

    const courseIds = enrollments.map((e) => e.courseId);
    if (courseIds.length === 0) {
      return res.json({ ok: true, data: [] });
    }

    const filter = { _id: { $in: courseIds } };
    if (category !== "All") {
      filter.courseType = category; // "Theory" or "Lab"
    }

    const courses = await Course.find(filter).sort({ code: 1 }).lean();

    return res.json({ ok: true, data: courses });
  } catch (e) {
    console.error("studentDashboard.myCourses error:", e);
    res.status(500).json({
      ok: false,
      message: "Failed to fetch enrolled courses",
    });
  }
};

/**
 * GET /api/students/me/courses/:courseId/attendance
 * Shows attendance for THIS student in THAT course.
 */
exports.myAttendanceForCourse = async (req, res) => {
  try {
    const userId = await getUserObjectId(req);
    if (!userId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Invalid courseId" });
    }

    // Check the student is actually enrolled in this course
    const isEnrolled = await Enrollment.exists({
      studentId: userId,
      courseId,
    });
    if (!isEnrolled) {
      return res.status(403).json({
        ok: false,
        message: "You are not enrolled in this course",
      });
    }

    // Get all attendance sheets for this course
    const sheets = await Attendance.find({ courseId })
      .sort({ date: 1 })
      .lean();

    const records = [];
    const summary = {
      totalClasses: 0,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    for (const sheet of sheets) {
      const row = sheet.rows.find(
        (r) => r.studentId.toString() === userId.toString()
      );
      if (!row) continue; // no record for this student that day

      summary.totalClasses += 1;
      if (row.status === "present") summary.present += 1;
      else if (row.status === "absent") summary.absent += 1;
      else if (row.status === "late") summary.late += 1;
      else if (row.status === "excused") summary.excused += 1;

      records.push({
        date: sheet.date,
        status: row.status,
        note: row.note || "",
      });
    }

    return res.json({
      ok: true,
      data: {
        summary,
        records,
      },
    });
  } catch (e) {
    console.error("studentDashboard.myAttendanceForCourse error:", e);
    res.status(500).json({
      ok: false,
      message: "Failed to fetch attendance",
    });
  }
};

/**
 * GET /api/students/me/courses/:courseId/marks
 * Returns all assessment scores for THIS student in THAT course.
 *
 * Uses ONLY AssessmentScore fields:
 * - courseId, studentId, assessmentName, score, totalMarks, cloIds, part
 */
exports.myMarksForCourse = async (req, res) => {
  try {
    const userId = await getUserObjectId(req);
    if (!userId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Invalid courseId" });
    }

    // Ensure student is enrolled
    const isEnrolled = await Enrollment.exists({
      studentId: userId,
      courseId,
    });
    if (!isEnrolled) {
      return res.status(403).json({
        ok: false,
        message: "You are not enrolled in this course",
      });
    }

    // Get all scores for this student + course
    const scores = await AssessmentScore.find({
      courseId,
      studentId: userId,
    }).lean();

    let totalScore = 0;
    let totalMax = 0;

    const rows = scores.map((s) => {
      const max = s.totalMarks || 0;
      let percent = null;

      if (max > 0) {
        percent = (s.score / max) * 100;
      }

      totalScore += s.score || 0;
      totalMax += max;

      return {
        _id: s._id,
        componentName: s.assessmentName,
        weight: max, // keeping shape for frontend compatibility
        maxScore: max,
        score: s.score,
        percent: percent != null ? Number(percent.toFixed(2)) : null,
        part: s.part,
        cloIds: s.cloIds || [], // expose cloIds here too (useful for frontends)
      };
    });

    const overallPercent =
      totalMax > 0
        ? Number(((totalScore / totalMax) * 100).toFixed(2))
        : null;

    return res.json({
      ok: true,
      data: {
        rows,
        summary: {
          totalWeightedScore: Number(totalScore.toFixed(2)),
          totalWeight: totalMax,
          overallPercent,
        },
      },
    });
  } catch (e) {
    console.error("studentDashboard.myMarksForCourse error:", e);
    res.status(500).json({
      ok: false,
      message: "Failed to fetch marks",
    });
  }
};

/**
 * GET /api/students/me/courses/:courseId/obe
 * OBE-style CLO attainment report for THIS student in THAT course.
 */
exports.myObeReportForCourse = async (req, res) => {
  try {
    const userId = await getUserObjectId(req);
    if (!userId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Invalid courseId" });
    }

    // Ensure student is enrolled
    const isEnrolled = await Enrollment.exists({
      studentId: userId,
      courseId,
    });
    if (!isEnrolled) {
      return res.status(403).json({
        ok: false,
        message: "You are not enrolled in this course",
      });
    }

    // 1) Get this student's scores in this course
    const scores = await AssessmentScore.find({
      courseId,
      studentId: userId,
    }).lean();

    // If there are no scores, early return with empty CLOs
    if (!scores.length) {
      return res.json({
        ok: true,
        data: {
          courseId,
          clos: [],
          overallCoursePercent: null,
        },
      });
    }

    // 2) Get CLO definitions for the course (theory + lab)
    const courseClo = await CourseClo.findOne({ courseId }).lean();
    if (!courseClo) {
      return res.json({
        ok: true,
        data: {
          courseId,
          clos: [],
          overallCoursePercent: null,
        },
      });
    }

    // Helper: map CLO ID -> { definition, totalMarks, obtainedMarks, assessmentNames:Set }
    const cloMap = new Map();

    const registerClo = (clo) => {
      if (!cloMap.has(clo.cloId)) {
        cloMap.set(clo.cloId, {
          definition: clo,
          totalMarks: 0,
          obtainedMarks: 0,
          assessmentNames: new Set(),
        });
      }
    };

    for (const clo of courseClo.theoryClos || []) registerClo(clo);
    for (const clo of courseClo.labClos || []) registerClo(clo);

    for (const s of scores) {
      const cloIds = s.cloIds || [];
      const max = s.totalMarks || 0;
      const obtained = s.score || 0;
      const assessmentName = s.assessmentName;

      if (!max || cloIds.length === 0) continue;

      const perCloMarks = max / cloIds.length;
      const ratio = obtained / max;

      for (const cloId of cloIds) {
        const entry = cloMap.get(cloId);
        if (!entry) continue;

        entry.totalMarks += perCloMarks;
        entry.obtainedMarks += ratio * perCloMarks;

        if (assessmentName) {
          entry.assessmentNames.add(assessmentName);
        }
      }
    }

    const closResults = [];
    let sumPercents = 0;
    let countPercents = 0;

    const classifyAttainment = (p) => {
      if (p == null) return "No Data";
      if (p >= 85) return "Excellent";
      if (p >= 70) return "Good";
      if (p >= 60) return "Satisfactory";
      return "Needs Improvement";
    };

    for (const [cloId, entry] of cloMap.entries()) {
      const def = entry.definition;
      let attainmentPercent = null;

      if (entry.totalMarks > 0) {
        attainmentPercent = Number(
          ((entry.obtainedMarks / entry.totalMarks) * 100).toFixed(2)
        );
        sumPercents += attainmentPercent;
        countPercents += 1;
      }

      closResults.push({
        cloId,
        description: def.description,
        bloom: def.bloom,
        graduateAttributes: def.graduateAttributes,
        attainmentPercent,
        level: classifyAttainment(attainmentPercent),
        assessments: Array.from(entry.assessmentNames),
      });
    }

    closResults.sort((a, b) => {
      const aNum = parseInt(String(a.cloId).match(/\d+/)?.[0] || "0", 10);
      const bNum = parseInt(String(b.cloId).match(/\d+/)?.[0] || "0", 10);
      return aNum - bNum;
    });

    const overallCoursePercent =
      countPercents > 0
        ? Number((sumPercents / countPercents).toFixed(2))
        : null;

    return res.json({
      ok: true,
      data: {
        courseId,
        clos: closResults,
        overallCoursePercent,
      },
    });
  } catch (e) {
    console.error("studentDashboard.myObeReportForCourse error:", e);
    res.status(500).json({
      ok: false,
      message: "Failed to fetch OBE report",
    });
  }
};

/**
 * GET /students/me/courses/:courseId/predictions
 *
 * Returns CLO-level ML predictions + interventions for THIS student in THAT course.
 * Source: CloScore collection (written by cloScoreService.recalculateCloScores)
 */
exports.myCloPredictionsForCourse = async (req, res) => {
  try {
    const userId = await getUserObjectId(req);
    if (!userId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Invalid courseId" });
    }

    // Ensure student is enrolled in this course
    const isEnrolled = await Enrollment.exists({
      studentId: userId,
      courseId,
    });
    if (!isEnrolled) {
      return res.status(403).json({
        ok: false,
        message: "You are not enrolled in this course",
      });
    }

    // Read CLO scores + predictions for this student & course
    const cloDoc = await CloScore.findOne({
      studentId: userId,
      courseId,
    }).lean();

    if (
      !cloDoc ||
      !Array.isArray(cloDoc.cloScores) ||
      cloDoc.cloScores.length === 0
    ) {
      return res.json({
        ok: true,
        data: {
          courseId,
          clos: [],
          summary: {
            hasAnyPrediction: false,
            totalClos: 0,
            totalWithPrediction: 0,
            avgProbability: null,
          },
          message:
            "No predictions available yet. Predictions will appear once marks exist for at least one assessment mapped to this course CLOs.",
        },
      });
    }

    // Map and normalize response for frontend
    const clos = cloDoc.cloScores.map((item) => {
      const ml = item.mlPrediction || null;
      const hasPrediction =
        !!ml &&
        typeof ml.probability === "number" &&
        !Number.isNaN(ml.probability);

      return {
        cloId: item.cloId,
        cloCode: item.cloCode,
        description: item.description,
        bloom: item.bloom,
        graduateAttributes: item.graduateAttributes || [],
        part: item.part,
        score: typeof item.score === "number" ? item.score : null,
        hasPrediction,
        mlPrediction: ml,

        // ✅ NEW: expose teacher-assigned interventions to the student page
        teacherInterventions: item.teacherInterventions || [],
      };
    });

    const totalClos = clos.length;
    const withPred = clos.filter((c) => c.hasPrediction);
    const totalWithPrediction = withPred.length;

    const avgProbability =
      totalWithPrediction > 0
        ? Number(
            (
              withPred.reduce(
                (sum, c) => sum + (c.mlPrediction?.probability || 0),
                0
              ) / totalWithPrediction
            ).toFixed(3)
          )
        : null;

    return res.json({
      ok: true,
      data: {
        courseId,
        clos,
        summary: {
          hasAnyPrediction: totalWithPrediction > 0,
          totalClos,
          totalWithPrediction,
          avgProbability,
        },
      },
    });
  } catch (e) {
    console.error("studentDashboard.myCloPredictionsForCourse error:", e);
    res.status(500).json({
      ok: false,
      message: "Failed to fetch CLO predictions",
    });
  }
};
