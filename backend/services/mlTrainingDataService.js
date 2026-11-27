// // backend/services/mlTrainingDataService.js
// const fs = require("fs");
// const path = require("path");

// const AssessmentScore = require("../models/AssessmentScore");
// const Attendance = require("../models/Attendance");
// const CloScore = require("../models/CloScore");
// const Course = require("../models/Course");
// const User = require("../models/User");
// const { getAssessmentWeight } = require("../utils/weightCalculator");

// function getStudentRegNumber(userDoc) {
//   if (!userDoc) return "";
//   return (
//     userDoc.studentRegNumber ||
//     userDoc.regNumber ||
//     userDoc.regNo ||
//     userDoc.registrationNumber ||
//     userDoc.username ||
//     userDoc.email ||
//     String(userDoc._id)
//   );
// }

// function getCourseCode(courseDoc) {
//   if (!courseDoc) return "";
//   return (
//     courseDoc.courseCode ||
//     courseDoc.code ||
//     courseDoc.course_id ||
//     courseDoc.name ||
//     String(courseDoc._id)
//   );
// }

// async function computeAttendancePct(courseId, studentId) {
//   const records = await Attendance.find({ courseId }).lean();
//   if (!records || records.length === 0) return 0;

//   let totalSessions = 0;
//   let attendedSessions = 0;

//   for (const rec of records) {
//     const row = rec.rows?.find(
//       (r) => String(r.studentId) === String(studentId)
//     );
//     if (!row) continue;

//     totalSessions += 1;

//     if (
//       row.status === "present" ||
//       row.status === "late" ||
//       row.status === "excused"
//     ) {
//       attendedSessions += 1;
//     }
//   }

//   if (totalSessions === 0) return 0;
//   return (attendedSessions / totalSessions) * 100;
// }

// /**
//  * Early-mode feature builder for a single CLO.
//  * Mirrors the logic in cloScoreService (buildEarlyMlFeaturesForClo).
//  *
//  * @param {Array} courseAssessments - all AssessmentScore docs for this course (all students)
//  * @param {Array} studentAssessments - AssessmentScore docs for THIS student+course
//  * @param {string} cloCode - CLO code, e.g. "CLO-1"
//  * @param {string} part - "Theory" | "Lab"
//  * @param {number} attendancePct - 0–100
//  */
// function buildEarlyFeaturesForClo(
//   courseAssessments,
//   studentAssessments,
//   cloCode,
//   part,
//   attendancePct
// ) {
//   const mappedNameSet = new Set();

//   // 1) Discover all mapped assessments for this CLO in this course
//   for (const a of courseAssessments) {
//     const { assessmentName, part: aPart, cloIds } = a;
//     if (!assessmentName || !Array.isArray(cloIds) || cloIds.length === 0) continue;
//     if (aPart !== part) continue;

//     const codes = cloIds.map((c) => String(c));
//     if (!codes.includes(cloCode)) continue;

//     const name = String(assessmentName).trim();
//     const w = getAssessmentWeight(part, name);
//     if (!Number.isFinite(w) || w <= 0) continue;

//     mappedNameSet.add(name);
//   }

//   const mappedAssessmentNames = Array.from(mappedNameSet);

//   // 2) Total weight over all mapped assessments
//   let totalWeight = 0;
//   for (const name of mappedAssessmentNames) {
//     const w = getAssessmentWeight(part, name);
//     if (Number.isFinite(w) && w > 0) totalWeight += w;
//   }
//   if (totalWeight <= 0) totalWeight = 1; // avoid division by zero

//   // 3) Completed assessments for this student
//   const pcts = [];
//   let weightedSumCompleted = 0;
//   let completedWeightSum = 0;

//   for (const a of studentAssessments) {
//     const { assessmentName, part: aPart, cloIds, score, totalMarks } = a;
//     if (!assessmentName || !Array.isArray(cloIds) || cloIds.length === 0) continue;
//     if (aPart !== part) continue;

//     const codes = cloIds.map((c) => String(c));
//     if (!codes.includes(cloCode)) continue;

//     const s = Number(score);
//     const t = Number(totalMarks);
//     if (!Number.isFinite(s) || !Number.isFinite(t) || t <= 0) continue;

//     const name = String(assessmentName).trim();
//     const w = getAssessmentWeight(part, name);
//     if (!Number.isFinite(w) || w <= 0) continue;

//     const pct = (s / t) * 100;
//     pcts.push(pct);
//     weightedSumCompleted += pct * w;
//     completedWeightSum += w;
//   }

//   let avgPct = 0;
//   let minPct = 0;
//   let maxPct = 0;

//   if (pcts.length > 0) {
//     const sum = pcts.reduce((acc, v) => acc + v, 0);
//     avgPct = sum / pcts.length;
//     minPct = Math.min(...pcts);
//     maxPct = Math.max(...pcts);
//   }

//   let weightedPct = 0;
//   if (completedWeightSum > 0) {
//     weightedPct = weightedSumCompleted / completedWeightSum;
//   }

//   const numCompleted = pcts.length;
//   const numMapped = mappedAssessmentNames.length;

//   let coverageRatio = 0;
//   if (totalWeight > 0) {
//     coverageRatio = completedWeightSum / totalWeight;
//   }
//   if (!Number.isFinite(coverageRatio)) coverageRatio = 0;
//   coverageRatio = Math.max(0, Math.min(coverageRatio, 1));

//   return {
//     attendance_pct: Number.isFinite(attendancePct) ? attendancePct : 0,
//     num_mapped_assessments: numMapped,
//     avg_mapped_pct: avgPct,
//     min_mapped_pct: minPct,
//     max_mapped_pct: maxPct,
//     weighted_mapped_pct: weightedPct,
//     num_completed_assessments: numCompleted,
//     coverage_ratio: coverageRatio,
//   };
// }

// /**
//  * Build ML training CSV from database in EARLY-FEATURE format.
//  *
//  * Columns:
//  *  - student_id
//  *  - course_id
//  *  - clo_id
//  *  - attendance_pct
//  *  - num_mapped_assessments
//  *  - avg_mapped_pct
//  *  - min_mapped_pct
//  *  - max_mapped_pct
//  *  - weighted_mapped_pct
//  *  - num_completed_assessments
//  *  - coverage_ratio
//  *  - clo_achieved (0/1)
//  */
// async function buildMlCsvFromDb(outputPath) {
//   const dir = path.dirname(outputPath);
//   fs.mkdirSync(dir, { recursive: true });

//   const header = [
//     "student_id",
//     "course_id",
//     "clo_id",
//     "attendance_pct",
//     "num_mapped_assessments",
//     "avg_mapped_pct",
//     "min_mapped_pct",
//     "max_mapped_pct",
//     "weighted_mapped_pct",
//     "num_completed_assessments",
//     "coverage_ratio",
//     "clo_achieved",
//   ];

//   const lines = [];
//   lines.push(header.join(","));

//   const cloDocs = await CloScore.find({})
//     .populate("studentId")
//     .populate("courseId")
//     .lean();

//   if (!cloDocs || cloDocs.length === 0) {
//     return {
//       ok: false,
//       path: outputPath,
//       totalRows: 0,
//       message: "No CloScore documents found.",
//     };
//   }

//   // Caches
//   const attendanceCache = new Map(); // courseId:studentId -> pct
//   const courseAssessmentsCache = new Map(); // courseId -> all assessments
//   const studentAssessmentsCache = new Map(); // courseId:studentId -> student assessments

//   for (const doc of cloDocs) {
//     const userDoc = doc.studentId;   // populated User
//     const courseDoc = doc.courseId;  // populated Course

//     if (!userDoc || !courseDoc) continue;

//     const studentId = userDoc._id;
//     const courseId = courseDoc._id;

//     const studentReg = getStudentRegNumber(userDoc);
//     const courseCode = getCourseCode(courseDoc);

//     const courseIdStr = String(courseId);
//     const studentIdStr = String(studentId);
//     const attKey = `${courseIdStr}:${studentIdStr}`;

//     // Attendance
//     let attendancePct;
//     if (attendanceCache.has(attKey)) {
//       attendancePct = attendanceCache.get(attKey);
//     } else {
//       attendancePct = await computeAttendancePct(courseId, studentId);
//       attendanceCache.set(attKey, attendancePct);
//     }

//     // Course assessments (all students)
//     let courseAssessments;
//     if (courseAssessmentsCache.has(courseIdStr)) {
//       courseAssessments = courseAssessmentsCache.get(courseIdStr);
//     } else {
//       courseAssessments = await AssessmentScore.find({ courseId }).lean();
//       courseAssessmentsCache.set(courseIdStr, courseAssessments);
//     }

//     // Student assessments
//     let studentAssessments;
//     if (studentAssessmentsCache.has(attKey)) {
//       studentAssessments = studentAssessmentsCache.get(attKey);
//     } else {
//       studentAssessments = await AssessmentScore.find({
//         courseId,
//         studentId,
//       }).lean();
//       studentAssessmentsCache.set(attKey, studentAssessments);
//     }

//     const cloScoreItems = doc.cloScores || [];
//     if (cloScoreItems.length === 0) continue;

//     for (const cloItem of cloScoreItems) {
//       const cloCode = cloItem.cloCode || String(cloItem.cloId);
//       const part = cloItem.part || "Theory";
//       const rawScore =
//         typeof cloItem.score === "number"
//           ? cloItem.score
//           : Number(cloItem.score);

//       if (!Number.isFinite(rawScore)) continue;

//       const cloAchieved = rawScore >= 50 ? 1 : 0;

//       const earlyFeatures = buildEarlyFeaturesForClo(
//         courseAssessments,
//         studentAssessments,
//         cloCode,
//         part,
//         attendancePct
//       );

//       const row = [
//         studentReg,
//         courseCode,
//         cloCode,
//         earlyFeatures.attendance_pct.toFixed(2),
//         earlyFeatures.num_mapped_assessments,
//         earlyFeatures.avg_mapped_pct.toFixed(2),
//         earlyFeatures.min_mapped_pct.toFixed(2),
//         earlyFeatures.max_mapped_pct.toFixed(2),
//         earlyFeatures.weighted_mapped_pct.toFixed(2),
//         earlyFeatures.num_completed_assessments,
//         earlyFeatures.coverage_ratio.toFixed(4),
//         cloAchieved,
//       ];

//       lines.push(row.join(","));
//     }
//   }

//   fs.writeFileSync(outputPath, lines.join("\n"), "utf8");

//   return {
//     ok: true,
//     path: outputPath,
//     totalRows: lines.length - 1,
//   };
// }

// module.exports = {
//   buildMlCsvFromDb,
// };
// backend/services/mlTrainingDataService.js
const fs = require("fs");
const path = require("path");

const AssessmentScore = require("../models/AssessmentScore");
// const Attendance = require("../models/Attendance"); // ❌ no longer needed here
const CloScore = require("../models/CloScore");
const Course = require("../models/Course");
const User = require("../models/User");
const { getAssessmentWeight } = require("../utils/weightCalculator");
// ✅ reuse the same attendance logic as cloScoreService
const { computeAttendancePct } = require("../utils/attendanceHelper");

function getStudentRegNumber(userDoc) {
  if (!userDoc) return "";
  return (
    userDoc.studentRegNumber ||
    userDoc.regNumber ||
    userDoc.regNo ||
    userDoc.registrationNumber ||
    userDoc.username ||
    userDoc.email ||
    String(userDoc._id)
  );
}

function getCourseCode(courseDoc) {
  if (!courseDoc) return "";
  return (
    courseDoc.courseCode ||
    courseDoc.code ||
    courseDoc.course_id ||
    courseDoc.name ||
    String(courseDoc._id)
  );
}

/**
 * Early-mode feature builder for a single CLO.
 * Mirrors the logic in cloScoreService (buildEarlyMlFeaturesForClo).
 *
 * @param {Array} courseAssessments - all AssessmentScore docs for this course (all students)
 * @param {Array} studentAssessments - AssessmentScore docs for THIS student+course
 * @param {string} cloCode - CLO code, e.g. "CLO-1"
 * @param {string} part - "Theory" | "Lab"
 * @param {number} attendancePct - 0–100
 */
function buildEarlyFeaturesForClo(
  courseAssessments,
  studentAssessments,
  cloCode,
  part,
  attendancePct
) {
  const mappedNameSet = new Set();

  // 1) Discover all mapped assessments for this CLO in this course
  for (const a of courseAssessments) {
    const { assessmentName, part: aPart, cloIds } = a;
    if (!assessmentName || !Array.isArray(cloIds) || cloIds.length === 0)
      continue;
    if (aPart !== part) continue;

    const codes = cloIds.map((c) => String(c));
    if (!codes.includes(cloCode)) continue;

    const name = String(assessmentName).trim();
    const w = getAssessmentWeight(part, name);
    if (!Number.isFinite(w) || w <= 0) continue;

    mappedNameSet.add(name);
  }

  const mappedAssessmentNames = Array.from(mappedNameSet);

  // 2) Total weight over all mapped assessments
  let totalWeight = 0;
  for (const name of mappedAssessmentNames) {
    const w = getAssessmentWeight(part, name);
    if (Number.isFinite(w) && w > 0) totalWeight += w;
  }
  if (totalWeight <= 0) totalWeight = 1; // avoid division by zero

  // 3) Completed assessments for this student
  const pcts = [];
  let weightedSumCompleted = 0;
  let completedWeightSum = 0;

  for (const a of studentAssessments) {
    const { assessmentName, part: aPart, cloIds, score, totalMarks } = a;
    if (!assessmentName || !Array.isArray(cloIds) || cloIds.length === 0)
      continue;
    if (aPart !== part) continue;

    const codes = cloIds.map((c) => String(c));
    if (!codes.includes(cloCode)) continue;

    const s = Number(score);
    const t = Number(totalMarks);
    if (!Number.isFinite(s) || !Number.isFinite(t) || t <= 0) continue;

    const name = String(assessmentName).trim();
    const w = getAssessmentWeight(part, name);
    if (!Number.isFinite(w) || w <= 0) continue;

    const pct = (s / t) * 100;
    pcts.push(pct);
    weightedSumCompleted += pct * w;
    completedWeightSum += w;
  }

  let avgPct = 0;
  let minPct = 0;
  let maxPct = 0;

  if (pcts.length > 0) {
    const sum = pcts.reduce((acc, v) => acc + v, 0);
    avgPct = sum / pcts.length;
    minPct = Math.min(...pcts);
    maxPct = Math.max(...pcts);
  }

  let weightedPct = 0;
  if (completedWeightSum > 0) {
    weightedPct = weightedSumCompleted / completedWeightSum;
  }

  const numCompleted = pcts.length;
  const numMapped = mappedAssessmentNames.length;

  let coverageRatio = 0;
  if (totalWeight > 0) {
    coverageRatio = completedWeightSum / totalWeight;
  }
  if (!Number.isFinite(coverageRatio)) coverageRatio = 0;
  coverageRatio = Math.max(0, Math.min(coverageRatio, 1));

  return {
    attendance_pct: Number.isFinite(attendancePct) ? attendancePct : 0,
    num_mapped_assessments: numMapped,
    avg_mapped_pct: avgPct,
    min_mapped_pct: minPct,
    max_mapped_pct: maxPct,
    weighted_mapped_pct: weightedPct,
    num_completed_assessments: numCompleted,
    coverage_ratio: coverageRatio,
  };
}

/**
 * Build ML training CSV from database in EARLY-FEATURE format.
 *
 * Columns:
 *  - student_id
 *  - course_id
 *  - clo_id
 *  - attendance_pct
 *  - num_mapped_assessments
 *  - avg_mapped_pct
 *  - min_mapped_pct
 *  - max_mapped_pct
 *  - weighted_mapped_pct
 *  - num_completed_assessments
 *  - coverage_ratio
 *  - clo_achieved (0/1)
 */
async function buildMlCsvFromDb(outputPath) {
  const dir = path.dirname(outputPath);
  fs.mkdirSync(dir, { recursive: true });

  const header = [
    "student_id",
    "course_id",
    "clo_id",
    "attendance_pct",
    "num_mapped_assessments",
    "avg_mapped_pct",
    "min_mapped_pct",
    "max_mapped_pct",
    "weighted_mapped_pct",
    "num_completed_assessments",
    "coverage_ratio",
    "clo_achieved",
  ];

  const lines = [];
  lines.push(header.join(","));

  const cloDocs = await CloScore.find({})
    .populate("studentId")
    .populate("courseId")
    .lean();

  if (!cloDocs || cloDocs.length === 0) {
    return {
      ok: false,
      path: outputPath,
      totalRows: 0,
      message: "No CloScore documents found.",
    };
  }

  // Caches
  const attendanceCache = new Map(); // courseId:studentId -> pct
  const courseAssessmentsCache = new Map(); // courseId -> all assessments
  const studentAssessmentsCache = new Map(); // courseId:studentId -> student assessments

  for (const doc of cloDocs) {
    const userDoc = doc.studentId; // populated User
    const courseDoc = doc.courseId; // populated Course

    if (!userDoc || !courseDoc) continue;

    const studentId = userDoc._id;
    const courseId = courseDoc._id;

    const studentReg = getStudentRegNumber(userDoc);
    const courseCode = getCourseCode(courseDoc);

    const courseIdStr = String(courseId);
    const studentIdStr = String(studentId);
    const attKey = `${courseIdStr}:${studentIdStr}`;

    // Attendance (using shared helper; only "present" counts as attended)
    let attendancePct;
    if (attendanceCache.has(attKey)) {
      attendancePct = attendanceCache.get(attKey);
    } else {
      attendancePct = await computeAttendancePct(courseId, studentId);
      attendanceCache.set(attKey, attendancePct);
    }

    // Course assessments (all students)
    let courseAssessments;
    if (courseAssessmentsCache.has(courseIdStr)) {
      courseAssessments = courseAssessmentsCache.get(courseIdStr);
    } else {
      courseAssessments = await AssessmentScore.find({ courseId }).lean();
      courseAssessmentsCache.set(courseIdStr, courseAssessments);
    }

    // Student assessments
    let studentAssessments;
    if (studentAssessmentsCache.has(attKey)) {
      studentAssessments = studentAssessmentsCache.get(attKey);
    } else {
      studentAssessments = await AssessmentScore.find({
        courseId,
        studentId,
      }).lean();
      studentAssessmentsCache.set(attKey, studentAssessments);
    }

    const cloScoreItems = doc.cloScores || [];
    if (cloScoreItems.length === 0) continue;

    for (const cloItem of cloScoreItems) {
      const cloCode = cloItem.cloCode || String(cloItem.cloId);
      const part = cloItem.part || "Theory";
      const rawScore =
        typeof cloItem.score === "number" ? cloItem.score : Number(cloItem.score);

      if (!Number.isFinite(rawScore)) continue;

      const cloAchieved = rawScore >= 50 ? 1 : 0;

      const earlyFeatures = buildEarlyFeaturesForClo(
        courseAssessments,
        studentAssessments,
        cloCode,
        part,
        attendancePct
      );

      const row = [
        studentReg,
        courseCode,
        cloCode,
        earlyFeatures.attendance_pct.toFixed(2),
        earlyFeatures.num_mapped_assessments,
        earlyFeatures.avg_mapped_pct.toFixed(2),
        earlyFeatures.min_mapped_pct.toFixed(2),
        earlyFeatures.max_mapped_pct.toFixed(2),
        earlyFeatures.weighted_mapped_pct.toFixed(2),
        earlyFeatures.num_completed_assessments,
        earlyFeatures.coverage_ratio.toFixed(4),
        cloAchieved,
      ];

      lines.push(row.join(","));
    }
  }

  fs.writeFileSync(outputPath, lines.join("\n"), "utf8");

  return {
    ok: true,
    path: outputPath,
    totalRows: lines.length - 1,
  };
}

module.exports = {
  buildMlCsvFromDb,
};
