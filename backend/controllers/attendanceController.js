

// // const mongoose = require("mongoose");
// // const AttendanceSheet = require("../models/AttendanceSheet");
// // const CourseRegistration = require("../models/CourseRegistration"); // or your enrollment model
// // const Student = require("../models/Student"); // adjust if needed

// // const STATUSES = ["present", "absent"];

// // function normalizeYmd(ymd) {
// //   if (!ymd) {
// //     const today = new Date().toISOString().slice(0, 10);
// //     return today;
// //   }
// //   return ymd.slice(0, 10);
// // }

// // /**
// //  * Build roster for a course:
// //  * returns [{ studentId, name, registrationNumber }]
// //  */
// // async function buildRoster(courseId) {
// //   const regs = await CourseRegistration.find({ course: courseId })
// //     .populate("student", "name registrationNumber userId")
// //     .lean();

// //   return regs.map((r) => {
// //     const s = r.student || {};
// //     return {
// //       studentId: s._id,
// //       name: s.name || "",
// //       registrationNumber: s.registrationNumber || s.userId || "",
// //     };
// //   });
// // }

// // /**
// //  * Compute per-student attendance stats across all sheets of this course:
// //  * stats[studentId] = { theoryTotal, theoryPresent, labTotal, labPresent }
// //  */
// // async function computeAttendanceStats(courseId) {
// //   const sheets = await AttendanceSheet.find({ course: courseId })
// //     .select("classType rows.studentId rows.status")
// //     .lean();

// //   const stats = new Map();

// //   for (const sheet of sheets) {
// //     const typeKey = sheet.classType === "Lab" ? "lab" : "theory";
// //     for (const row of sheet.rows || []) {
// //       if (!row.studentId) continue;
// //       const id = row.studentId.toString();
// //       let st = stats.get(id);
// //       if (!st) {
// //         st = {
// //           theoryTotal: 0,
// //           theoryPresent: 0,
// //           labTotal: 0,
// //           labPresent: 0,
// //         };
// //         stats.set(id, st);
// //       }

// //       if (typeKey === "theory") {
// //         st.theoryTotal += 1;
// //         if (row.status === "present") st.theoryPresent += 1;
// //       } else {
// //         st.labTotal += 1;
// //         if (row.status === "present") st.labPresent += 1;
// //       }
// //     }
// //   }

// //   return stats;
// // }

// // /**
// //  * Auto-generate sessionLabel, e.g. "Class 1", "Lab 2"
// //  */
// // async function assignSessionLabelIfNeeded(sheet) {
// //   if (sheet.sessionLabel) return;

// //   const classType = sheet.classType === "Lab" ? "Lab" : "Class";
// //   const count = await AttendanceSheet.countDocuments({
// //     course: sheet.course,
// //     classType: sheet.classType,
// //     _id: { $ne: sheet._id },
// //   });

// //   sheet.sessionLabel = `${classType} ${count + 1}`;
// // }

// // // GET /api/attendance/sheet?courseId=...&date=YYYY-MM-DD
// // exports.getSheet = async (req, res) => {
// //   try {
// //     const { courseId } = req.query;
// //     let { date } = req.query;

// //     if (!courseId) {
// //       return res
// //         .status(400)
// //         .json({ ok: false, message: "courseId is required" });
// //     }

// //     const ymd = normalizeYmd(date);
// //     const dateObj = new Date(ymd);

// //     // Find existing sheet
// //     let sheet = await AttendanceSheet.findOne({
// //       course: courseId,
// //       date: dateObj,
// //     })
// //       .populate("rows.studentId", "name registrationNumber userId")
// //       .lean();

// //     // If no sheet yet → build empty sheet from roster (not saved)
// //     if (!sheet) {
// //       const roster = await buildRoster(courseId);
// //       sheet = {
// //         _id: null,
// //         course: new mongoose.Types.ObjectId(courseId),
// //         date: dateObj,
// //         classType: "Theory",
// //         startTime: "",
// //         endTime: "",
// //         description: "",
// //         sessionLabel: null,
// //         rows: roster.map((r) => ({
// //           studentId: r.studentId,
// //           status: "",
// //           _student: {
// //             name: r.name,
// //             registrationNumber: r.registrationNumber,
// //           },
// //         })),
// //       };
// //     }

// //     // Compute global attendance stats across all sessions
// //     const stats = await computeAttendanceStats(courseId);

// //     // Build rows for frontend
// //     const rowsDto = (sheet.rows || []).map((r) => {
// //       const stuObj =
// //         r.studentId && typeof r.studentId === "object"
// //           ? r.studentId
// //           : r._student || {};
// //       const id =
// //         (r.studentId &&
// //           (r.studentId._id ? r.studentId._id.toString() : r.studentId.toString())) ||
// //         "";

// //       const per = id && stats.get(id)
// //         ? stats.get(id)
// //         : {
// //             theoryTotal: 0,
// //             theoryPresent: 0,
// //             labTotal: 0,
// //             labPresent: 0,
// //           };

// //       const theoryPct =
// //         per.theoryTotal > 0
// //           ? (per.theoryPresent / per.theoryTotal) * 100
// //           : 0;
// //       const labPct =
// //         per.labTotal > 0 ? (per.labPresent / per.labTotal) * 100 : 0;

// //       return {
// //         studentId: id,
// //         name: stuObj.name || "",
// //         registrationNumber:
// //           stuObj.registrationNumber || stuObj.userId || "",
// //         status: STATUSES.includes(r.status) ? r.status : "",
// //         theoryPct,
// //         labPct,
// //       };
// //     });

// //     res.json({
// //       ok: true,
// //       data: {
// //         courseId,
// //         date: ymd,
// //         classType: sheet.classType || "Theory",
// //         startTime: sheet.startTime || "",
// //         endTime: sheet.endTime || "",
// //         description: sheet.description || "",
// //         sessionLabel: sheet.sessionLabel || null,
// //         rows: rowsDto,
// //       },
// //     });
// //   } catch (e) {
// //     console.error("getSheet error:", e);
// //     res
// //       .status(500)
// //       .json({ ok: false, message: "Failed to load attendance sheet" });
// //   }
// // };

// // // POST /api/attendance/sheet
// // // body: { courseId, date, classType, startTime, endTime, description, rows: [{studentId, status}] }
// // exports.saveSheet = async (req, res) => {
// //   try {
// //     const {
// //       courseId,
// //       date,
// //       classType = "Theory",
// //       startTime = "",
// //       endTime = "",
// //       description = "",
// //       rows = [],
// //     } = req.body;

// //     if (!courseId || !date) {
// //       return res
// //         .status(400)
// //         .json({ ok: false, message: "courseId and date are required" });
// //     }

// //     const ymd = normalizeYmd(date);
// //     const dateObj = new Date(ymd);

// //     const filteredRows = (rows || []).filter((r) =>
// //       STATUSES.includes(r.status)
// //     );

// //     let sheet = await AttendanceSheet.findOne({
// //       course: courseId,
// //       date: dateObj,
// //     });

// //     if (!sheet) {
// //       sheet = new AttendanceSheet({
// //         course: courseId,
// //         date: dateObj,
// //         classType,
// //         startTime,
// //         endTime,
// //         description,
// //         rows: filteredRows.map((r) => ({
// //           studentId: r.studentId,
// //           status: r.status,
// //         })),
// //       });

// //       await assignSessionLabelIfNeeded(sheet);
// //     } else {
// //       sheet.classType = classType;
// //       sheet.startTime = startTime;
// //       sheet.endTime = endTime;
// //       sheet.description = description;

// //       // Merge/update rows
// //       const existingById = new Map();
// //       for (const row of sheet.rows) {
// //         existingById.set(row.studentId.toString(), row);
// //       }

// //       for (const r of filteredRows) {
// //         const key = r.studentId.toString();
// //         const existing = existingById.get(key);
// //         if (existing) {
// //           existing.status = r.status;
// //         } else {
// //           sheet.rows.push({
// //             studentId: r.studentId,
// //             status: r.status,
// //           });
// //         }
// //       }
// //     }

// //     await sheet.save();

// //     res.json({ ok: true, data: { id: sheet._id } });
// //   } catch (e) {
// //     console.error("saveSheet error:", e);
// //     res
// //       .status(500)
// //       .json({ ok: false, message: "Failed to save attendance sheet" });
// //   }
// // };

// // // GET /api/attendance/days?courseId=...&limit=60  (kept for compatibility if you still use it elsewhere)
// // exports.listDays = async (req, res) => {
// //   try {
// //     const { courseId } = req.query;
// //     const limit = Number(req.query.limit || 60);

// //     if (!courseId) {
// //       return res
// //         .status(400)
// //         .json({ ok: false, message: "courseId is required" });
// //     }

// //     const days = await AttendanceSheet.find({ course: courseId })
// //       .sort({ date: -1 })
// //       .limit(limit)
// //       .select("date updatedAt sessionLabel classType")
// //       .lean();

// //     res.json({ ok: true, data: days });
// //   } catch (e) {
// //     console.error("listDays error:", e);
// //     res
// //       .status(500)
// //       .json({ ok: false, message: "Failed to list attendance days" });
// //   }
// // };

// // // DELETE /api/attendance/sheet?courseId=...&date=YYYY-MM-DD
// // exports.deleteSheet = async (req, res) => {
// //   try {
// //     const { courseId, date } = req.query;
// //     if (!courseId || !date) {
// //       return res
// //         .status(400)
// //         .json({ ok: false, message: "courseId and date are required" });
// //     }

// //     const ymd = normalizeYmd(date);
// //     const dateObj = new Date(ymd);

// //     await AttendanceSheet.deleteOne({ course: courseId, date: dateObj });
// //     res.json({ ok: true });
// //   } catch (e) {
// //     console.error("deleteSheet error:", e);
// //     res
// //       .status(500)
// //       .json({ ok: false, message: "Failed to delete attendance sheet" });
// //   }
// // };
// // backend/controllers/attendanceController.js

// const mongoose = require("mongoose");
// const AttendanceSheet = require("../models/AttendanceSheet"); // adjust if your model name is different
// const CourseRegistration = require("../models/CourseRegistration"); // enrollment model (course + student)
// const Student = require("../models/Student"); // if needed elsewhere

// const STATUSES = ["present", "absent"];

// function normalizeYmd(ymd) {
//   if (!ymd) {
//     const today = new Date().toISOString().slice(0, 10);
//     return today;
//   }
//   return ymd.slice(0, 10);
// }

// /**
//  * Build roster for a course:
//  * returns [{ studentId, name, registrationNumber }]
//  */
// async function buildRoster(courseId) {
//   const regs = await CourseRegistration.find({ course: courseId })
//     .populate("student", "name registrationNumber userId")
//     .lean();

//   return regs.map((r) => {
//     const s = r.student || {};
//     return {
//       studentId: s._id,
//       name: s.name || "",
//       // prefer registrationNumber, fall back to userId if needed
//       registrationNumber: s.registrationNumber || s.userId || "",
//     };
//   });
// }

// /**
//  * Compute per-student attendance stats across all sheets of this course:
//  * stats[studentId] = { theoryTotal, theoryPresent, labTotal, labPresent }
//  */
// async function computeAttendanceStats(courseId) {
//   const sheets = await AttendanceSheet.find({ course: courseId })
//     .select("classType rows.studentId rows.status")
//     .lean();

//   const stats = new Map();

//   for (const sheet of sheets) {
//     const typeKey = sheet.classType === "Lab" ? "lab" : "theory";
//     for (const row of sheet.rows || []) {
//       if (!row.studentId) continue;
//       const id = row.studentId.toString();
//       let st = stats.get(id);
//       if (!st) {
//         st = {
//           theoryTotal: 0,
//           theoryPresent: 0,
//           labTotal: 0,
//           labPresent: 0,
//         };
//         stats.set(id, st);
//       }

//       if (typeKey === "theory") {
//         st.theoryTotal += 1;
//         if (row.status === "present") st.theoryPresent += 1;
//       } else {
//         st.labTotal += 1;
//         if (row.status === "present") st.labPresent += 1;
//       }
//     }
//   }

//   return stats;
// }

// /**
//  * Auto-generate sessionLabel, e.g. "Class 1", "Lab 2"
//  * based on how many sessions of the same type already exist.
//  */
// async function assignSessionLabelIfNeeded(sheet) {
//   if (sheet.sessionLabel) return;

//   const classTypeLabel = sheet.classType === "Lab" ? "Lab" : "Class";

//   const count = await AttendanceSheet.countDocuments({
//     course: sheet.course,
//     classType: sheet.classType,
//     _id: { $ne: sheet._id },
//   });

//   sheet.sessionLabel = `${classTypeLabel} ${count + 1}`;
// }

// /**
//  * GET /api/attendance/sheet?courseId=...&date=YYYY-MM-DD
//  *
//  * Returns:
//  * {
//  *   ok: true,
//  *   data: {
//  *     courseId,
//  *     date,
//  *     classType,
//  *     startTime,
//  *     endTime,
//  *     description,
//  *     sessionLabel,
//  *     rows: [{
//  *       studentId,
//  *       name,
//  *       registrationNumber,
//  *       status,
//  *       theoryPct,
//  *       labPct
//  *     }]
//  *   }
//  * }
//  */
// async function getSheet(req, res) {
//   try {
//     const { courseId } = req.query;
//     let { date } = req.query;

//     if (!courseId) {
//       return res
//         .status(400)
//         .json({ ok: false, message: "courseId is required" });
//     }

//     const ymd = normalizeYmd(date);
//     const dateObj = new Date(ymd);

//     // Build roster for *all* students in the course
//     const roster = await buildRoster(courseId);

//     // Find existing sheet (for that course + date)
//     let sheet = await AttendanceSheet.findOne({
//       course: courseId,
//       date: dateObj,
//     })
//       .select("course date classType startTime endTime description sessionLabel rows")
//       .lean();

//     const classType = sheet?.classType || "Theory";
//     const startTime = sheet?.startTime || "";
//     const endTime = sheet?.endTime || "";
//     const description = sheet?.description || "";
//     const sessionLabel = sheet?.sessionLabel || null;

//     // Map of studentId -> row from sheet
//     const existingByStudent = new Map();
//     if (sheet && Array.isArray(sheet.rows)) {
//       for (const r of sheet.rows) {
//         if (!r.studentId) continue;
//         existingByStudent.set(r.studentId.toString(), r);
//       }
//     }

//     // Compute global attendance stats across all sessions
//     const stats = await computeAttendanceStats(courseId);

//     // Build rows for frontend by merging roster + existing marks
//     const rowsDto = roster.map((r) => {
//       const key = r.studentId.toString();
//       const storedRow = existingByStudent.get(key) || {};
//       const status = STATUSES.includes(storedRow.status)
//         ? storedRow.status
//         : "";

//       const per = stats.get(key) || {
//         theoryTotal: 0,
//         theoryPresent: 0,
//         labTotal: 0,
//         labPresent: 0,
//       };

//       const theoryPct =
//         per.theoryTotal > 0
//           ? (per.theoryPresent / per.theoryTotal) * 100
//           : 0;
//       const labPct =
//         per.labTotal > 0 ? (per.labPresent / per.labTotal) * 100 : 0;

//       return {
//         studentId: key,
//         name: r.name || "",
//         registrationNumber: r.registrationNumber || "",
//         status,
//         theoryPct,
//         labPct,
//       };
//     });

//     res.json({
//       ok: true,
//       data: {
//         courseId,
//         date: ymd,
//         classType,
//         startTime,
//         endTime,
//         description,
//         sessionLabel,
//         rows: rowsDto,
//       },
//     });
//   } catch (e) {
//     console.error("getSheet error:", e);
//     res
//       .status(500)
//       .json({ ok: false, message: "Failed to load attendance sheet" });
//   }
// }

// /**
//  * POST /api/attendance/sheet
//  *
//  * Body:
//  * {
//  *   courseId,
//  *   date,
//  *   classType,
//  *   startTime,
//  *   endTime,
//  *   description,
//  *   rows: [{ studentId, status }]
//  * }
//  */
// async function saveSheet(req, res) {
//   try {
//     const {
//       courseId,
//       date,
//       classType = "Theory",
//       startTime = "",
//       endTime = "",
//       description = "",
//       rows = [],
//     } = req.body;

//     if (!courseId || !date) {
//       return res
//         .status(400)
//         .json({ ok: false, message: "courseId and date are required" });
//     }

//     const ymd = normalizeYmd(date);
//     const dateObj = new Date(ymd);

//     const filteredRows = (rows || []).filter((r) =>
//       STATUSES.includes(r.status)
//     );

//     let sheet = await AttendanceSheet.findOne({
//       course: courseId,
//       date: dateObj,
//     });

//     if (!sheet) {
//       // Create new sheet
//       sheet = new AttendanceSheet({
//         course: courseId,
//         date: dateObj,
//         classType,
//         startTime,
//         endTime,
//         description,
//         rows: filteredRows.map((r) => ({
//           studentId: r.studentId,
//           status: r.status,
//         })),
//       });

//       // Auto-assign session label: Class 1, Lab 2, etc.
//       await assignSessionLabelIfNeeded(sheet);
//     } else {
//       // Update meta
//       sheet.classType = classType;
//       sheet.startTime = startTime;
//       sheet.endTime = endTime;
//       sheet.description = description;

//       // Merge/update rows
//       const existingById = new Map();
//       for (const row of sheet.rows) {
//         existingById.set(row.studentId.toString(), row);
//       }

//       for (const r of filteredRows) {
//         const key = r.studentId.toString();
//         const existing = existingById.get(key);
//         if (existing) {
//           existing.status = r.status;
//         } else {
//           sheet.rows.push({
//             studentId: r.studentId,
//             status: r.status,
//           });
//         }
//       }
//     }

//     await sheet.save();

//     res.json({ ok: true, data: { id: sheet._id } });
//   } catch (e) {
//     console.error("saveSheet error:", e);
//     res
//       .status(500)
//       .json({ ok: false, message: "Failed to save attendance sheet" });
//   }
// }

// /**
//  * GET /api/attendance/days?courseId=...&limit=60
//  *
//  * Returns a list of days with counts:
//  * {
//  *   ok: true,
//  *   data: [{
//  *     date,
//  *     updatedAt,
//  *     sessionLabel,
//  *     classType,
//  *     totalCount,
//  *     presentCount,
//  *     absentCount
//  *   }]
//  * }
//  */
// async function listDays(req, res) {
//   try {
//     const { courseId } = req.query;
//     const limit = Number(req.query.limit || 60);

//     if (!courseId) {
//       return res
//         .status(400)
//         .json({ ok: false, message: "courseId is required" });
//     }

//     const sheets = await AttendanceSheet.find({ course: courseId })
//       .sort({ date: -1 })
//       .limit(limit)
//       .lean();

//     const days = sheets.map((s) => {
//       const rows = s.rows || [];
//       const totalCount = rows.length;
//       const presentCount = rows.filter((r) => r.status === "present").length;
//       const absentCount = rows.filter((r) => r.status === "absent").length;

//       return {
//         date: s.date,
//         updatedAt: s.updatedAt,
//         sessionLabel: s.sessionLabel || null,
//         classType: s.classType || "Theory",
//         totalCount,
//         presentCount,
//         absentCount,
//       };
//     });

//     res.json({ ok: true, data: days });
//   } catch (e) {
//     console.error("listDays error:", e);
//     res
//       .status(500)
//       .json({ ok: false, message: "Failed to list attendance days" });
//   }
// }

// /**
//  * DELETE /api/attendance/sheet?courseId=...&date=YYYY-MM-DD
//  */
// async function deleteSheet(req, res) {
//   try {
//     const { courseId, date } = req.query;
//     if (!courseId || !date) {
//       return res
//         .status(400)
//         .json({ ok: false, message: "courseId and date are required" });
//     }

//     const ymd = normalizeYmd(date);
//     const dateObj = new Date(ymd);

//     await AttendanceSheet.deleteOne({ course: courseId, date: dateObj });
//     res.json({ ok: true });
//   } catch (e) {
//     console.error("deleteSheet error:", e);
//     res
//       .status(500)
//       .json({ ok: false, message: "Failed to delete attendance sheet" });
//   }
// }

// // Export with both old & new names to be safe with your existing routes
// exports.getSheet = getSheet;
// exports.saveSheet = saveSheet;
// exports.listDays = listDays;
// exports.deleteSheet = deleteSheet;

// // Optional alias names (if your routes use these):
// exports.getAttendanceSheet = getSheet;
// exports.saveAttendanceSheet = saveSheet;
// exports.listAttendanceDays = listDays;
// exports.deleteAttendanceSheet = deleteSheet;
const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const User = require("../models/User");
const Student = require("../models/Student"); // <-- important
const Enrollment = require("../models/Enrollment"); // For building roster from enrollments
const xlsx = require("xlsx");

const STATUSES = ["present", "absent"];

/**
 * Normalize YYYY-MM-DD
 */
function normalizeYmd(ymd) {
  if (!ymd) {
    const today = new Date().toISOString().slice(0, 10);
    return today;
  }
  return ymd.slice(0, 10);
}

/**
 * Compute per-student attendance stats across all sheets of this course:
 * stats[studentId] = { theoryTotal, theoryPresent, labTotal, labPresent }
 */
async function computeAttendanceStats(courseId) {
  const sheets = await Attendance.find({ courseId })
    .select("classType rows.studentId rows.status")
    .lean();

  const stats = new Map();

  for (const sheet of sheets) {
    const typeKey = sheet.classType === "Lab" ? "lab" : "theory";

    for (const row of sheet.rows || []) {
      if (!row.studentId) continue;
      const id = row.studentId.toString();

      let st = stats.get(id);
      if (!st) {
        st = {
          theoryTotal: 0,
          theoryPresent: 0,
          labTotal: 0,
          labPresent: 0,
        };
        stats.set(id, st);
      }

      if (typeKey === "theory") {
        st.theoryTotal += 1;
        if (row.status === "present") st.theoryPresent += 1;
      } else {
        st.labTotal += 1;
        if (row.status === "present") st.labPresent += 1;
      }
    }
  }

  return stats;
}

/**
 * Auto-generate sessionLabel, e.g. "Class 1", "Lab 2"
 * based on how many sessions of the same type already exist.
 */
async function assignSessionLabelIfNeeded(sheetDoc) {
  if (sheetDoc.sessionLabel) return;

  const classTypeLabel = sheetDoc.classType === "Lab" ? "Lab" : "Class";

  const count = await Attendance.countDocuments({
    courseId: sheetDoc.courseId,
    classType: sheetDoc.classType,
    _id: { $ne: sheetDoc._id },
  });

  sheetDoc.sessionLabel = `${classTypeLabel} ${count + 1}`;
}

/**
 * GET /api/attendance/sheet?courseId=...&date=YYYY-MM-DD
 */
async function getSheet(req, res) {
  try {
    const { courseId } = req.query;
    let { date } = req.query;

    if (!courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId is required" });
    }

    const ymd = normalizeYmd(date);
    const dateObj = new Date(ymd);

    // 1) Sheet for this specific day
    let sheetForDay = await Attendance.findOne({
      courseId,
      date: dateObj,
    })
      .populate("rows.studentId", "name userId username") // User fields
      .select(
        "courseId date classType startTime endTime description sessionLabel rows"
      )
      .lean();

    // 2) Roster source: today’s sheet, or latest sheet if today’s doesn’t exist
    let rosterSource = sheetForDay;
    if (!rosterSource) {
      rosterSource = await Attendance.findOne({ courseId })
        .sort({ date: -1 })
        .populate("rows.studentId", "name userId username")
        .select(
          "courseId date classType startTime endTime description sessionLabel rows"
        )
        .lean();
    }

    // 3) No sheets at all → build roster from Enrollment model
    if (!rosterSource) {
      // Fetch enrolled students for this course
      const enrollments = await Enrollment.find({ courseId })
        .populate("studentId", "name userId username")
        .lean();

      // If no enrollments, return empty rows
      if (!enrollments.length) {
        return res.json({
          ok: true,
          data: {
            courseId,
            date: ymd,
            classType: "Theory",
            startTime: "",
            endTime: "",
            description: "",
            sessionLabel: null,
            rows: [],
          },
        });
      }

      // Build registration number mapping: User._id → Student.registrationNumber
      const userIds = enrollments
        .filter((e) => e.studentId && e.studentId._id)
        .map((e) => e.studentId._id);

      const regByUserId = new Map();
      if (userIds.length) {
        const studentDocs = await Student.find({
          userId: { $in: userIds },
        })
          .select("userId registrationNumber")
          .lean();

        for (const s of studentDocs) {
          if (s.userId) {
            regByUserId.set(String(s.userId), s.registrationNumber || "");
          }
        }
      }

      // Build rows DTO from enrollments
      const rowsDto = enrollments
        .filter((e) => e.studentId && e.studentId._id)
        .map((e) => {
          const stu = e.studentId;
          const sid = stu._id.toString();
          const registrationNumber = regByUserId.get(sid) || "";

          return {
            studentId: sid,
            name: stu.name || "",
            registrationNumber,
            status: "",
            theoryPct: 0,
            labPct: 0,
          };
        });

      return res.json({
        ok: true,
        data: {
          courseId,
          date: ymd,
          classType: "Theory",
          startTime: "",
          endTime: "",
          description: "",
          sessionLabel: null,
          rows: rowsDto,
        },
      });
    }

    // Meta fields: prefer today's sheet; fallback to roster source
    const classType =
      sheetForDay?.classType || rosterSource.classType || "Theory";
    const startTime = sheetForDay?.startTime || "";
    const endTime = sheetForDay?.endTime || "";
    const description = sheetForDay?.description || "";
    const sessionLabel = sheetForDay?.sessionLabel || null;

    // Map of existing rows for THIS specific day (if any) by studentId
    const existingByStudent = new Map();
    if (sheetForDay && Array.isArray(sheetForDay.rows)) {
      for (const r of sheetForDay.rows) {
        if (!r.studentId) continue;
        const key =
          (r.studentId._id ? r.studentId._id : r.studentId).toString();
        existingByStudent.set(key, r);
      }
    }

    // 4) Overall stats across ALL sheets for this course
    const stats = await computeAttendanceStats(courseId);

    // 4.5) Build mapping: User._id → Student.registrationNumber
    const userObjectIds = [];
    for (const r of rosterSource.rows || []) {
      const stu = r.studentId || {};
      if (stu._id) {
        userObjectIds.push(stu._id);
      } else if (r.studentId) {
        userObjectIds.push(r.studentId);
      }
    }

    const regByUserIdObj = new Map();
    if (userObjectIds.length) {
      const studentDocs = await Student.find({
        userId: { $in: userObjectIds }, // Student.userId is ObjectId(User._id)
      })
        .select("userId registrationNumber")
        .lean();

      for (const s of studentDocs) {
        if (s.userId) {
          regByUserIdObj.set(String(s.userId), s.registrationNumber || "");
        }
      }
    }

    // 5) Build DTO rows from rosterSource
    const rowsDto = (rosterSource.rows || []).map((r) => {
      const stu = r.studentId || {};
      const userObjId = stu._id || r.studentId || "";
      const sid = userObjId ? userObjId.toString() : "";

      // Use status from today's sheet if exists, else blank
      const dayRow = existingByStudent.get(sid);
      const rawStatus = dayRow ? dayRow.status : "";
      const status = STATUSES.includes(rawStatus) ? rawStatus : "";

      const per = stats.get(sid) || {
        theoryTotal: 0,
        theoryPresent: 0,
        labTotal: 0,
        labPresent: 0,
      };

      const theoryPct =
        per.theoryTotal > 0
          ? (per.theoryPresent / per.theoryTotal) * 100
          : 0;
      const labPct =
        per.labTotal > 0 ? (per.labPresent / per.labTotal) * 100 : 0;

      // ✅ Registration number from Student.userId → User._id
      let registrationNumber = "";
      if (userObjId && regByUserIdObj.has(String(userObjId))) {
        registrationNumber = regByUserIdObj.get(String(userObjId));
      }

      return {
        studentId: sid,
        name: stu.name || "",
        registrationNumber,
        status,
        theoryPct,
        labPct,
      };
    });

    res.json({
      ok: true,
      data: {
        courseId,
        date: ymd,
        classType,
        startTime,
        endTime,
        description,
        sessionLabel,
        rows: rowsDto,
      },
    });
  } catch (e) {
    console.error("getSheet error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to load attendance sheet" });
  }
}

/**
 * POST /api/attendance/sheet
 * 
 * Supports multiple sessions per day by matching on courseId + date + startTime + classType.
 * This allows "Class 1" at 09:00 and "Class 2" at 11:00 on the same day.
 */
async function upsertSheet(req, res) {
  try {
    const {
      courseId,
      date,
      classType = "Theory",
      startTime = "",
      endTime = "",
      description = "",
      rows = [],
    } = req.body;

    if (!courseId || !date) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId and date are required" });
    }

    if (!startTime) {
      return res
        .status(400)
        .json({ ok: false, message: "startTime is required to identify the session" });
    }

    const ymd = normalizeYmd(date);
    const dateObj = new Date(ymd);

    const filteredRows = (rows || []).filter((r) =>
      STATUSES.includes(r.status)
    );

    // Match by courseId + date + startTime + classType to support multiple sessions per day
    let sheet = await Attendance.findOne({
      courseId,
      date: dateObj,
      startTime,
      classType,
    });

    if (!sheet) {
      // New sheet - create it
      sheet = new Attendance({
        courseId,
        date: dateObj,
        classType,
        startTime,
        endTime,
        description,
        rows: filteredRows.map((r) => ({
          studentId: r.studentId,
          status: r.status,
        })),
      });

      await assignSessionLabelIfNeeded(sheet);
    } else {
      // Update existing sheet (same session)
      sheet.endTime = endTime;
      sheet.description = description;

      // Merge/update rows
      const existingById = new Map();
      for (const row of sheet.rows) {
        existingById.set(row.studentId.toString(), row);
      }

      for (const r of filteredRows) {
        const key = r.studentId.toString();
        const existing = existingById.get(key);
        if (existing) {
          existing.status = r.status;
        } else {
          sheet.rows.push({
            studentId: r.studentId,
            status: r.status,
          });
        }
      }
    }

    if (req.user?._id) {
      sheet.updatedBy = req.user._id;
    }

    await sheet.save();

    res.json({ ok: true, data: { id: sheet._id } });
  } catch (e) {
    console.error("upsertSheet error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to save attendance sheet" });
  }
}

/**
 * PATCH /api/attendance/sheet/row
 */
async function patchRow(req, res) {
  try {
    const {
      courseId,
      date,
      studentId,
      status,
      classType,
      startTime,
      endTime,
      description,
    } = req.body;

    if (!courseId || !date || !studentId) {
      return res.status(400).json({
        ok: false,
        message: "courseId, date and studentId are required",
      });
    }

    const ymd = normalizeYmd(date);
    const dateObj = new Date(ymd);

    let sheet = await Attendance.findOne({
      courseId,
      date: dateObj,
    });

    // If no sheet and status is invalid/empty → nothing to do
    if (!sheet && !STATUSES.includes(status)) {
      return res.json({ ok: true, data: null });
    }

    if (!sheet) {
      // create minimal sheet
      sheet = new Attendance({
        courseId,
        date: dateObj,
        classType: classType || "Theory",
        startTime: startTime || "",
        endTime: endTime || "",
        description: description || "",
        rows: [],
      });
      await assignSessionLabelIfNeeded(sheet);
    } else {
      // optional meta updates
      if (classType) sheet.classType = classType;
      if (typeof startTime === "string") sheet.startTime = startTime;
      if (typeof endTime === "string") sheet.endTime = endTime;
      if (typeof description === "string") sheet.description = description;
    }

    const sid = new mongoose.Types.ObjectId(studentId);

    const idx = sheet.rows.findIndex(
      (r) => r.studentId.toString() === sid.toString()
    );

    if (!STATUSES.includes(status)) {
      // Treat as clear/delete
      if (idx !== -1) {
        sheet.rows.splice(idx, 1);
      }
    } else {
      if (idx === -1) {
        sheet.rows.push({ studentId: sid, status });
      } else {
        sheet.rows[idx].status = status;
      }
    }

    if (req.user?._id) {
      sheet.updatedBy = req.user._id;
    }

    await sheet.save();

    res.json({ ok: true });
  } catch (e) {
    console.error("patchRow error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to update attendance row" });
  }
}

/**
 * GET /api/attendance/days?courseId=...&limit=60
 */
async function listDays(req, res) {
  try {
    const { courseId } = req.query;
    const limit = Number(req.query.limit || 60);

    if (!courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId is required" });
    }

    const sheets = await Attendance.find({ courseId })
      .sort({ date: -1 })
      .limit(limit)
      .lean();

    const days = sheets.map((s) => {
      const rows = s.rows || [];
      const totalCount = rows.length;
      const presentCount = rows.filter((r) => r.status === "present").length;
      const absentCount = rows.filter((r) => r.status === "absent").length;

      return {
        date: s.date,
        updatedAt: s.updatedAt,
        sessionLabel: s.sessionLabel || null,
        classType: s.classType || "Theory",
        totalCount,
        presentCount,
        absentCount,
      };
    });

    res.json({ ok: true, data: days });
  } catch (e) {
    console.error("listDays error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to list attendance days" });
  }
}

/**
 * DELETE /api/attendance/sheet?courseId=...&date=YYYY-MM-DD
 */
async function removeSheet(req, res) {
  try {
    const { courseId, date } = req.query;
    if (!courseId || !date) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId and date are required" });
    }

    const ymd = normalizeYmd(date);
    const dateObj = new Date(ymd);

    await Attendance.deleteOne({ courseId, date: dateObj });
    res.json({ ok: true });
  } catch (e) {
    console.error("removeSheet error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to delete attendance sheet" });
  }
}

/**
 * GET /api/attendance/template?courseId=xxx
 * 
 * Generates an Excel template with enrolled students for bulk attendance upload.
 * Returns .xlsx file with columns: RegistrationNumber, StudentName, Status
 */
async function getTemplate(req, res) {
  try {
    const { courseId } = req.query;

    if (!courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "courseId is required" });
    }

    // Get enrolled students for this course
    const enrollments = await Enrollment.find({ courseId })
      .populate("studentId", "name userId username")
      .lean();

    if (!enrollments.length) {
      return res
        .status(404)
        .json({ ok: false, message: "No students enrolled in this course" });
    }

    // Get registration numbers from Student model
    const userIds = enrollments
      .filter((e) => e.studentId && e.studentId._id)
      .map((e) => e.studentId._id);

    const regByUserId = new Map();
    if (userIds.length) {
      const studentDocs = await Student.find({
        userId: { $in: userIds },
      })
        .select("userId registrationNumber")
        .lean();

      for (const s of studentDocs) {
        if (s.userId) {
          regByUserId.set(String(s.userId), s.registrationNumber || "");
        }
      }
    }

    // Build data for Excel
    const data = [];

    for (const enrollment of enrollments) {
      if (!enrollment.studentId) continue;

      const stu = enrollment.studentId;
      const userId = stu._id.toString();
      const regNumber = regByUserId.get(userId) || stu.userId || stu.username || "";
      const name = (stu.name || "").replace(/,/g, " ");

      data.push({
        "RegistrationNumber": regNumber,
        "StudentName": name,
        "Status": "" // Empty for teacher to fill
      });
    }

    // Create workbook and worksheet
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(data);

    // Set column widths
    const wscols = [
      { wch: 20 }, // RegistrationNumber
      { wch: 30 }, // StudentName
      { wch: 15 }, // Status
    ];
    ws["!cols"] = wscols;

    xlsx.utils.book_append_sheet(wb, ws, "Attendance");

    // Generate buffer
    const buffer = xlsx.write(wb, { type: "buffer", bookType: "xlsx" });

    // Send as downloadable Excel file
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="attendance_template.xlsx"`
    );
    res.send(buffer);
  } catch (e) {
    console.error("getTemplate error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to generate template" });
  }
}

/**
 * POST /api/attendance/bulk-upload
 * 
 * Processes uploaded Excel file and saves attendance records.
 * 
 * Request body (multipart/form-data):
 * - file: Excel file with columns RegistrationNumber, StudentName, Status
 * - courseId: Course ID
 * - date: YYYY-MM-DD
 * - classType: "Theory" or "Lab"
 * - startTime: "HH:MM"
 * - endTime: "HH:MM"
 * - description: Optional
 */
async function bulkUpload(req, res) {
  try {
    const { courseId, date, classType, startTime, endTime, description } = req.body;
    const file = req.file;

    // Validate required fields
    if (!courseId) {
      return res.status(400).json({ ok: false, message: "courseId is required" });
    }
    if (!date) {
      return res.status(400).json({ ok: false, message: "date is required" });
    }
    if (!startTime) {
      return res.status(400).json({ ok: false, message: "startTime is required" });
    }
    if (!endTime) {
      return res.status(400).json({ ok: false, message: "endTime is required" });
    }
    if (!file) {
      return res.status(400).json({ ok: false, message: "Please select a file to upload" });
    }

    // Validate file type
    const originalName = file.originalname || "";
    if (!originalName.match(/\.(xlsx|xls)$/i)) {
      // Clean up uploaded file
      const fs = require("fs");
      if (file.path) fs.unlinkSync(file.path);
      return res.status(400).json({
        ok: false,
        message: "Only Excel files are allowed (.xlsx, .xls)"
      });
    }

    // Read file
    const fs = require("fs");

    let workbook;
    try {
      workbook = xlsx.readFile(file.path);
    } catch (err) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ ok: false, message: "Failed to read Excel file" });
    }

    // Clean up uploaded file
    fs.unlinkSync(file.path);

    // Get first sheet
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    // Convert to JSON
    const jsonData = xlsx.utils.sheet_to_json(worksheet);

    if (jsonData.length === 0) {
      return res.status(400).json({ ok: false, message: "The uploaded file is empty" });
    }

    // Normalize keys (remove spaces, lowercase)
    // We expect RegistrationNumber, Status
    // But user might change header slightly, so let's try to be flexible

    // Helper to find key case-insensitive
    const findKey = (obj, keyword) => {
      const keys = Object.keys(obj);
      return keys.find(k => k.toLowerCase().includes(keyword.toLowerCase()));
    };

    // Get enrolled students with registration numbers
    const enrollments = await Enrollment.find({ courseId })
      .populate("studentId", "name userId username")
      .lean();

    if (!enrollments.length) {
      return res.status(404).json({
        ok: false,
        message: "No students enrolled in this course"
      });
    }

    // Build registration number -> User._id mapping
    const userIds = enrollments
      .filter((e) => e.studentId && e.studentId._id)
      .map((e) => e.studentId._id);

    const studentDocs = await Student.find({
      userId: { $in: userIds },
    })
      .select("userId registrationNumber")
      .lean();

    // Map: registrationNumber -> userId (as string)
    const regToUserId = new Map();
    for (const s of studentDocs) {
      if (s.registrationNumber && s.userId) {
        regToUserId.set(s.registrationNumber.toLowerCase(), String(s.userId));
      }
    }

    // Also map by username/userId from User model as fallback
    for (const e of enrollments) {
      if (e.studentId) {
        const stu = e.studentId;
        const userId = String(stu._id);
        if (stu.userId) regToUserId.set(String(stu.userId).toLowerCase(), userId);
        if (stu.username) regToUserId.set(String(stu.username).toLowerCase(), userId);
      }
    }

    // Parse data rows
    const errors = [];
    const attendanceRows = [];
    const processedStudents = new Set();

    jsonData.forEach((row, index) => {
      const rowNum = index + 2; // +2 for 1-based index and header row

      const regKey = findKey(row, "registration") || findKey(row, "reg");
      const statusKey = findKey(row, "status");

      if (!regKey) {
        // Skip if mostly empty row
        return;
      }

      const regNumber = String(row[regKey] || "").trim();
      const status = String(row[statusKey] || "").trim().toLowerCase();

      // Skip empty rows
      if (!regNumber && !status) return;

      // Validate registration number
      if (!regNumber) {
        errors.push(`Row ${rowNum}: Missing registration number`);
        return;
      }

      // Validate status
      if (!status) {
        errors.push(`Row ${rowNum}: Missing status for ${regNumber}`);
        return;
      }
      if (!STATUSES.includes(status)) {
        errors.push(`Row ${rowNum}: Invalid status '${status}' for ${regNumber}. Must be 'present' or 'absent'`);
        return;
      }

      // Find student
      const userId = regToUserId.get(regNumber.toLowerCase());
      if (!userId) {
        errors.push(`Row ${rowNum}: Student with registration number '${regNumber}' not found in this course`);
        return;
      }

      // Check for duplicates
      if (processedStudents.has(userId)) {
        errors.push(`Row ${rowNum}: Duplicate entry for ${regNumber}`);
        return;
      }

      processedStudents.add(userId);
      attendanceRows.push({
        studentId: userId,
        status: status,
      });
    });

    // Check if we have any valid rows
    if (attendanceRows.length === 0) {
      const errorMsg = errors.length > 0
        ? `No valid attendance records found. Errors:\n${errors.join("\n")}`
        : "No valid attendance records found in the file";
      return res.status(400).json({ ok: false, message: errorMsg });
    }

    // Normalize date
    const ymd = normalizeYmd(date);
    const dateObj = new Date(ymd);

    // Check for existing sheet with same course + date + startTime + classType
    let sheet = await Attendance.findOne({
      courseId,
      date: dateObj,
      startTime,
      classType: classType || "Theory",
    });

    if (!sheet) {
      // Create new sheet
      sheet = new Attendance({
        courseId,
        date: dateObj,
        classType: classType || "Theory",
        startTime,
        endTime,
        description: description || "",
        rows: attendanceRows,
      });

      await assignSessionLabelIfNeeded(sheet);
    } else {
      // Update existing sheet
      sheet.endTime = endTime;
      sheet.description = description || "";

      // Merge/update rows
      const existingById = new Map();
      for (const row of sheet.rows) {
        existingById.set(row.studentId.toString(), row);
      }

      for (const r of attendanceRows) {
        const key = r.studentId.toString();
        const existing = existingById.get(key);
        if (existing) {
          existing.status = r.status;
        } else {
          sheet.rows.push(r);
        }
      }
    }

    if (req.user?._id) {
      sheet.updatedBy = req.user._id;
    }

    await sheet.save();

    // Prepare response
    const response = {
      ok: true,
      data: {
        id: sheet._id,
        sessionLabel: sheet.sessionLabel,
        totalProcessed: attendanceRows.length,
        presentCount: attendanceRows.filter(r => r.status === "present").length,
        absentCount: attendanceRows.filter(r => r.status === "absent").length,
      },
    };

    // Include warnings if any
    if (errors.length > 0) {
      response.warnings = errors;
    }

    res.json(response);
  } catch (e) {
    console.error("bulkUpload error:", e);
    res
      .status(500)
      .json({ ok: false, message: "Failed to process bulk upload" });
  }
}

// ----------------- EXPORTS -----------------

exports.listDays = listDays;
exports.getSheet = getSheet;
exports.upsertSheet = upsertSheet;
exports.patchRow = patchRow;
exports.removeSheet = removeSheet;
exports.getTemplate = getTemplate;
exports.bulkUpload = bulkUpload;

// Aliases for any existing attendanceApi usage
exports.getAttendanceSheet = getSheet;
exports.saveAttendanceSheet = upsertSheet;
exports.listAttendanceDays = listDays;
exports.deleteAttendanceSheet = removeSheet;
