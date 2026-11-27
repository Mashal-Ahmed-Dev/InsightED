
// // backend/controllers/teacherCourseController.js
// const Assignment = require("../models/Assignment");
// const Course = require("../models/Course");
// const User = require("../models/User");
// const AssessmentComponent = require("../models/AssessmentComponent");
// const AssessmentScore = require("../models/AssessmentScore");
// const { recalculateCloScores } = require("../services/cloScoreService");

// async function getUserObjectId(req) {
//   if (req.user?._id) return req.user._id;
//   if (req.user?.id) return req.user.id;
//   if (req.user?.userId) {
//     const u = await User.findOne({ userId: req.user.userId }).select("_id");
//     return u?._id;
//   }
//   return null;
// }

// // GET /api/teachers/me/courses?category=All|Theory|Lab
// exports.myCourses = async (req, res) => {
//   try {
//     const { category = "All" } = req.query;
//     const userId = await getUserObjectId(req);
//     if (!userId)
//       return res
//         .status(401)
//         .json({ ok: false, message: "Unauthorized" });

//     const assignments = await Assignment.find({ teacher: userId }).select(
//       "course"
//     );
//     const courseIds = assignments.map((a) => a.course);
//     const filter = { _id: { $in: courseIds } };
//     if (category !== "All") filter.courseType = category;

//     const courses = await Course.find(filter).sort({ code: 1 }).lean();
//     res.json({ ok: true, data: courses });
//   } catch (e) {
//     console.error("myCourses error:", e);
//     res
//       .status(500)
//       .json({ ok: false, message: "Failed to fetch courses" });
//   }
// };

// // POST /api/teachers/courses/:courseId/assessments
// // Body: { assessmentName, totalMarks }
// exports.upsertAssessmentForTeacher = async (req, res) => {
//   try {
//     const { courseId } = req.params;
//     const { assessmentName, totalMarks } = req.body || {};

//     if (!courseId || !assessmentName || totalMarks == null) {
//       return res.status(400).json({
//         ok: false,
//         message:
//           "courseId, assessmentName and totalMarks are required",
//       });
//     }

//     const teacherId = await getUserObjectId(req);
//     if (!teacherId) {
//       return res
//         .status(401)
//         .json({ ok: false, message: "Unauthorized" });
//     }

//     // ensure this teacher is actually assigned to this course
//     const ownsCourse = await Assignment.exists({
//       course: courseId,
//       teacher: teacherId,
//     });

//     if (!ownsCourse) {
//       return res.status(403).json({
//         ok: false,
//         message: "You are not assigned to this course",
//       });
//     }

//     const maxScore = Number(totalMarks);

//     const component = await AssessmentComponent.findOneAndUpdate(
//       { courseId, name: assessmentName },
//       {
//         $set: {
//           courseId,
//           name: assessmentName,
//           maxScore,
//           isActive: true,
//         },
//       },
//       { new: true, upsert: true }
//     );

//     return res.json({
//       ok: true,
//       message: "Assessment saved",
//       data: component,
//     });
//   } catch (e) {
//     console.error("upsertAssessmentForTeacher error:", e);
//     return res
//       .status(500)
//       .json({ ok: false, message: "Failed to save assessment" });
//   }
// };

// // DELETE /api/teachers/courses/:courseId/assessments/:assessmentName
// // - Only if this teacher teaches that course
// // - Deletes all AssessmentScore docs for that course + assessmentName
// // - Recalculates CLO scores for affected students
// exports.deleteAssessmentForTeacher = async (req, res) => {
//   try {
//     const { courseId, assessmentName } = req.params;
//     if (!courseId || !assessmentName) {
//       return res.status(400).json({
//         ok: false,
//         message: "courseId and assessmentName are required",
//       });
//     }

//     const teacherId = await getUserObjectId(req);
//     if (!teacherId) {
//       return res
//         .status(401)
//         .json({ ok: false, message: "Unauthorized" });
//     }

//     // verify this teacher owns the course
//     const ownsCourse = await Assignment.exists({
//       course: courseId,
//       teacher: teacherId,
//     });

//     if (!ownsCourse) {
//       return res.status(403).json({
//         ok: false,
//         message: "You are not assigned to this course",
//       });
//     }

//     // Find scores to know which students to recalc
//     const scores = await AssessmentScore.find({
//       courseId,
//       assessmentName,
//     }).select("studentId courseId");

//     if (!scores.length) {
//       return res.json({
//         ok: true,
//         message: "No marks found for this assessment",
//       });
//     }

//     // Delete all those scores
//     await AssessmentScore.deleteMany({ courseId, assessmentName });

//     // Recalculate CLO scores for affected student-course pairs
//     const uniquePairs = new Set(
//       scores.map(
//         (s) => `${s.studentId.toString()}::${s.courseId.toString()}`
//       )
//     );

//     for (const key of uniquePairs) {
//       const [studentId, cId] = key.split("::");
//       try {
//         await recalculateCloScores(studentId, cId);
//       } catch (err) {
//         console.error(
//           "[TEACHER DELETE ASSESSMENT] CLO recalculation failed",
//           { studentId, courseId: cId, err: err.message }
//         );
//       }
//     }

//     return res.json({
//       ok: true,
//       message: "Assessment marks deleted and CLO scores updated",
//     });
//   } catch (e) {
//     console.error("deleteAssessmentForTeacher error:", e);
//     return res.status(500).json({
//       ok: false,
//       message: "Failed to delete assessment marks",
//     });
//   }
// };
// backend/controllers/teacherCourseController.js
const mongoose = require("mongoose");

const Assignment = require("../models/Assignment");
const Course = require("../models/Course");
const User = require("../models/User");
const AssessmentComponent = require("../models/AssessmentComponent");
const AssessmentScore = require("../models/AssessmentScore");
const { recalculateCloScores } = require("../services/cloScoreService");

// ✅ NEW: for interventions & student listing
const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");
const CloScore = require("../models/CloScore");

async function getUserObjectId(req) {
  if (req.user?._id) return req.user._id;
  if (req.user?.id) return req.user.id;
  if (req.user?.userId) {
    const u = await User.findOne({ userId: req.user.userId }).select("_id");
    return u?._id;
  }
  return null;
}

// ==========================================================
// EXISTING ENDPOINTS (unchanged)
// ==========================================================

// GET /api/teachers/me/courses?category=All|Theory|Lab
exports.myCourses = async (req, res) => {
  try {
    const { category = "All" } = req.query;
    const userId = await getUserObjectId(req);
    if (!userId)
      return res
        .status(401)
        .json({ ok: false, message: "Unauthorized" });

    const assignments = await Assignment.find({ teacher: userId }).select(
      "course"
    );
    const courseIds = assignments.map((a) => a.course);
    const filter = { _id: { $in: courseIds } };
    if (category !== "All") filter.courseType = category;

    const courses = await Course.find(filter).sort({ code: 1 }).lean();
    res.json({ ok: true, data: courses });
  } catch (e) {
    console.error("myCourses error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to fetch courses" });
  }
};

// POST /api/teachers/courses/:courseId/assessments
// Body: { assessmentName, totalMarks }
exports.upsertAssessmentForTeacher = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { assessmentName, totalMarks } = req.body || {};

    if (!courseId || !assessmentName || totalMarks == null) {
      return res.status(400).json({
        ok: false,
        message:
          "courseId, assessmentName and totalMarks are required",
      });
    }

    const teacherId = await getUserObjectId(req);
    if (!teacherId) {
      return res
        .status(401)
        .json({ ok: false, message: "Unauthorized" });
    }

    // ensure this teacher is actually assigned to this course
    const ownsCourse = await Assignment.exists({
      course: courseId,
      teacher: teacherId,
    });

    if (!ownsCourse) {
      return res.status(403).json({
        ok: false,
        message: "You are not assigned to this course",
      });
    }

    const maxScore = Number(totalMarks);

    const component = await AssessmentComponent.findOneAndUpdate(
      { courseId, name: assessmentName },
      {
        $set: {
          courseId,
          name: assessmentName,
          maxScore,
          isActive: true,
        },
      },
      { new: true, upsert: true }
    );

    return res.json({
      ok: true,
      message: "Assessment saved",
      data: component,
    });
  } catch (e) {
    console.error("upsertAssessmentForTeacher error:", e);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to save assessment" });
  }
};

// DELETE /api/teachers/courses/:courseId/assessments/:assessmentName
// - Only if this teacher teaches that course
// - Deletes all AssessmentScore docs for that course + assessmentName
// - Recalculates CLO scores for affected students
exports.deleteAssessmentForTeacher = async (req, res) => {
  try {
    const { courseId, assessmentName } = req.params;
    if (!courseId || !assessmentName) {
      return res.status(400).json({
        ok: false,
        message: "courseId and assessmentName are required",
      });
    }

    const teacherId = await getUserObjectId(req);
    if (!teacherId) {
      return res
        .status(401)
        .json({ ok: false, message: "Unauthorized" });
    }

    // verify this teacher owns the course
    const ownsCourse = await Assignment.exists({
      course: courseId,
      teacher: teacherId,
    });

    if (!ownsCourse) {
      return res.status(403).json({
        ok: false,
        message: "You are not assigned to this course",
      });
    }

    // Find scores to know which students to recalc
    const scores = await AssessmentScore.find({
      courseId,
      assessmentName,
    }).select("studentId courseId");

    if (!scores.length) {
      return res.json({
        ok: true,
        message: "No marks found for this assessment",
      });
    }

    // Delete all those scores
    await AssessmentScore.deleteMany({ courseId, assessmentName });

    // Recalculate CLO scores for affected student-course pairs
    const uniquePairs = new Set(
      scores.map(
        (s) => `${s.studentId.toString()}::${s.courseId.toString()}`
      )
    );

    for (const key of uniquePairs) {
      const [studentId, cId] = key.split("::");
      try {
        await recalculateCloScores(studentId, cId);
      } catch (err) {
        console.error(
          "[TEACHER DELETE ASSESSMENT] CLO recalculation failed",
          { studentId, courseId: cId, err: err.message }
        );
      }
    }

    return res.json({
      ok: true,
      message: "Assessment marks deleted and CLO scores updated",
    });
  } catch (e) {
    console.error("deleteAssessmentForTeacher error:", e);
    return res.status(500).json({
      ok: false,
      message: "Failed to delete assessment marks",
    });
  }
};

// ==========================================================
// NEW ENDPOINTS FOR MANAGE INTERVENTIONS
// ==========================================================

// GET /api/teachers/courses/:courseId/interventions?part=Theory|Lab&cloCode=CLO-1
// Returns per-student:
//  - registrationNumber, name, username
//  - cloScore (attained CLO %)
//  - mlPrediction (full object, including probability, riskLevel)
//  - mlInterventions (array from mlPrediction.interventions)
//  - teacherInterventions (array of strings)
exports.getInterventionsForCourseClo = async (req, res) => {
  try {
    const teacherId = await getUserObjectId(req);
    if (!teacherId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId } = req.params;
    const { part = "Theory", cloCode } = req.query || {};

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid courseId" });
    }

    if (!["Theory", "Lab"].includes(part)) {
      return res
        .status(400)
        .json({ ok: false, message: "part must be Theory or Lab" });
    }

    if (!cloCode) {
      return res
        .status(400)
        .json({ ok: false, message: "cloCode is required" });
    }

    // Ensure this teacher actually teaches this course
    const ownsCourse = await Assignment.exists({
      teacher: teacherId,
      course: courseId,
    });

    if (!ownsCourse) {
      return res
        .status(403)
        .json({ ok: false, message: "You do not teach this course" });
    }

    // 1) Get all enrollments for this course
    const enrolls = await Enrollment.find({ courseId })
      .populate({
        path: "studentId", // ref: User
        select: "name username userId",
      })
      .lean();

    if (!enrolls.length) {
      return res.json({ ok: true, data: [] });
    }

    const userObjectIds = enrolls
      .map((e) => e.studentId?._id)
      .filter((id) => id);

    // 2) Map User -> Student.registrationNumber
    const students = await Student.find({
      userId: { $in: userObjectIds },
    })
      .select("registrationNumber userId")
      .lean();

    const regMap = {};
    students.forEach((s) => {
      regMap[String(s.userId)] = s.registrationNumber;
    });

    // 3) Load CLO scores for these students in this course
    const cloDocs = await CloScore.find({
      courseId,
      studentId: { $in: userObjectIds },
    }).lean();

    const cloByStudent = new Map();

    cloDocs.forEach((doc) => {
      const sid = String(doc.studentId);
      if (!Array.isArray(doc.cloScores)) return;
      const item = doc.cloScores.find(
        (c) => c.cloCode === cloCode && c.part === part
      );
      if (item) {
        cloByStudent.set(sid, item);
      }
    });

    // 4) Build rows
    const rows = enrolls.map((e) => {
      const userIdStr = String(e.studentId?._id);
      const cloItem = cloByStudent.get(userIdStr);

      const ml = cloItem?.mlPrediction || null;
      const mlInterventions = (ml && ml.interventions) || [];
      const teacherInterventions = cloItem?.teacherInterventions || [];

      return {
        studentUserId: userIdStr,
        name: e.studentId?.name || "",
        username: e.studentId?.username || "",
        registrationNumber: regMap[userIdStr] || null,
        cloScore:
          typeof cloItem?.score === "number" ? cloItem.score : null,
        mlPrediction: ml,
        mlInterventions,
        teacherInterventions,
      };
    });

    return res.json({ ok: true, data: rows });
  } catch (e) {
    console.error(
      "getInterventionsForCourseClo error:",
      e.message || e
    );
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch interventions",
    });
  }
};

// POST /api/teachers/courses/:courseId/students/:studentId/clos/:cloCode/teacher-interventions
// Body: { text, part: "Theory" | "Lab" }
exports.addTeacherIntervention = async (req, res) => {
  try {
    const teacherId = await getUserObjectId(req);
    if (!teacherId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId, studentId, cloCode } = req.params;
    const { text, part = "Theory" } = req.body || {};

    if (!text || !text.trim()) {
      return res
        .status(400)
        .json({ ok: false, message: "Intervention text is required" });
    }

    if (!["Theory", "Lab"].includes(part)) {
      return res
        .status(400)
        .json({ ok: false, message: "part must be Theory or Lab" });
    }

    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(studentId)
    ) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid courseId or studentId" });
    }

    // verify this teacher owns the course
    const ownsCourse = await Assignment.exists({
      teacher: teacherId,
      course: courseId,
    });
    if (!ownsCourse) {
      return res
        .status(403)
        .json({ ok: false, message: "You do not teach this course" });
    }

    const doc = await CloScore.findOne({
      studentId,
      courseId,
    });

    if (!doc || !Array.isArray(doc.cloScores)) {
      return res.status(404).json({
        ok: false,
        message: "No CLO scores found for this student & course",
      });
    }

    const item = doc.cloScores.find(
      (c) => c.cloCode === cloCode && c.part === part
    );
    if (!item) {
      return res.status(404).json({
        ok: false,
        message: "CLO item not found for this student",
      });
    }

    if (!Array.isArray(item.teacherInterventions)) {
      item.teacherInterventions = [];
    }

    item.teacherInterventions.push(text.trim());
    await doc.save();

    return res.json({
      ok: true,
      message: "Intervention added",
      data: item.teacherInterventions,
    });
  } catch (e) {
    console.error("addTeacherIntervention error:", e);
    return res.status(500).json({
      ok: false,
      message: "Failed to add intervention",
    });
  }
};

// DELETE /api/teachers/courses/:courseId/students/:studentId/clos/:cloCode/teacher-interventions/:index
// Query: ?part=Theory|Lab
exports.deleteTeacherIntervention = async (req, res) => {
  try {
    const teacherId = await getUserObjectId(req);
    if (!teacherId) {
      return res.status(401).json({ ok: false, message: "Unauthorized" });
    }

    const { courseId, studentId, cloCode, index } = req.params;
    const { part = "Theory" } = req.query || {};

    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid intervention index" });
    }

    if (!["Theory", "Lab"].includes(part)) {
      return res
        .status(400)
        .json({ ok: false, message: "part must be Theory or Lab" });
    }

    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(studentId)
    ) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid courseId or studentId" });
    }

    const ownsCourse = await Assignment.exists({
      teacher: teacherId,
      course: courseId,
    });
    if (!ownsCourse) {
      return res
        .status(403)
        .json({ ok: false, message: "You do not teach this course" });
    }

    const doc = await CloScore.findOne({
      studentId,
      courseId,
    });

    if (!doc || !Array.isArray(doc.cloScores)) {
      return res.status(404).json({
        ok: false,
        message: "No CLO scores found for this student & course",
      });
    }

    const item = doc.cloScores.find(
      (c) => c.cloCode === cloCode && c.part === part
    );
    if (!item) {
      return res.status(404).json({
        ok: false,
        message: "CLO item not found for this student",
      });
    }

    if (!Array.isArray(item.teacherInterventions)) {
      item.teacherInterventions = [];
    }

    if (idx >= item.teacherInterventions.length) {
      return res.status(400).json({
        ok: false,
        message: "Intervention index out of range",
      });
    }

    item.teacherInterventions.splice(idx, 1);
    await doc.save();

    return res.json({
      ok: true,
      message: "Intervention removed",
      data: item.teacherInterventions,
    });
  } catch (e) {
    console.error("deleteTeacherIntervention error:", e);
    return res.status(500).json({
      ok: false,
      message: "Failed to remove intervention",
    });
  }
};
