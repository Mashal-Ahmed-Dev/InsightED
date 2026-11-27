const mongoose = require("mongoose");
const AssessmentScore = require("../models/AssessmentScore");
const AssessmentComponent = require("../models/AssessmentComponent"); // optional but useful for metadata
const CloScore = require("../models/CloScore");
const { recalculateCloScores } = require("../services/cloScoreService");
const xlsx = require("xlsx");
const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");

// Small helper
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * GET /api/assessment-scores?courseId=&assessmentName=
 * - Returns all scores for a given course
 * - Optionally filtered by a specific assessment (e.g. "Quiz3")
 */
exports.list = async (req, res) => {
  try {
    const { courseId, assessmentName } = req.query;

    if (!courseId || !isValidObjectId(courseId)) {
      return res
        .status(400)
        .json({ ok: false, message: "Valid courseId is required" });
    }

    const filter = { courseId };
    if (assessmentName) {
      filter.assessmentName = assessmentName;
    }

    const rows = await AssessmentScore.find(filter)
      .select("_id studentId assessmentName score totalMarks cloIds part")
      .lean();

    return res.json({ ok: true, data: rows });
  } catch (e) {
    console.error("❌ [ASSESSMENT SCORE] list failed:", e.message);
    return res
      .status(500)
      .json({ ok: false, message: "Failed to load scores" });
  }
};

/**
 * POST /api/assessment-scores/bulk
 * Body: { rows: [ { courseId, studentId, assessmentName?, score, totalMarks?, part?, cloIds?, componentId? }, ... ] }
 *
 * - Upserts AssessmentScore docs per (courseId, studentId, assessmentName)
 * - After commit, recalculates CLO scores per (studentId, courseId)
 */
exports.bulkUpsert = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { rows } = req.body;

    if (!Array.isArray(rows) || rows.length === 0) {
      await session.abortTransaction();
      return res
        .status(400)
        .json({ ok: false, message: "rows must be a non-empty array" });
    }

    const normalized = [];
    const componentCache = new Map(); // componentId -> component doc

    for (const r of rows) {
      const {
        courseId,
        studentId,
        assessmentName,
        score: scoreRaw,
        totalMarks,
        part,
        cloIds,
        componentId,
      } = r;

      if (!courseId || !studentId) {
        await session.abortTransaction();
        return res
          .status(400)
          .json({ ok: false, message: "courseId and studentId are required" });
      }

      if (!isValidObjectId(courseId) || !isValidObjectId(studentId)) {
        await session.abortTransaction();
        return res
          .status(400)
          .json({ ok: false, message: "Invalid courseId or studentId" });
      }

      const cid = courseId;
      const sid = studentId;
      const score = Number(scoreRaw);

      if (!Number.isFinite(score)) {
        await session.abortTransaction();
        return res
          .status(400)
          .json({ ok: false, message: "Score must be a valid number" });
      }

      // Optional: use AssessmentComponent as metadata source if componentId is given
      let component = null;
      if (componentId) {
        if (!isValidObjectId(componentId)) {
          await session.abortTransaction();
          return res
            .status(400)
            .json({ ok: false, message: "Invalid componentId" });
        }

        if (componentCache.has(componentId)) {
          component = componentCache.get(componentId);
        } else {
          component = await AssessmentComponent.findById(componentId).lean();
          if (!component) {
            await session.abortTransaction();
            return res.status(400).json({
              ok: false,
              message: `Assessment component not found: ${componentId}`,
            });
          }
          componentCache.set(componentId, component);
        }
      }

      // Derive required fields for AssessmentScore schema
      const finalAssessmentName =
        assessmentName ||
        component?.name ||
        component?.title ||
        component?.assessmentName ||
        `Component_${component?._id || "Unknown"}`;

      const maxMarksFromComponent = component?.maxMarks || null;
      const finalTotalMarks =
        totalMarks != null ? Number(totalMarks) : maxMarksFromComponent;

      if (!Number.isFinite(finalTotalMarks) || finalTotalMarks <= 0) {
        await session.abortTransaction();
        return res.status(400).json({
          ok: false,
          message:
            "totalMarks must be a positive number, or a valid maxMarks on component",
        });
      }

      const finalPart =
        part ||
        component?.part || // e.g. "Theory" or "Lab"
        "Theory";

      if (!["Theory", "Lab"].includes(finalPart)) {
        await session.abortTransaction();
        return res.status(400).json({
          ok: false,
          message: `Invalid part '${finalPart}'. Must be 'Theory' or 'Lab'`,
        });
      }

      let finalCloIds = [];
      if (Array.isArray(cloIds) && cloIds.length > 0) {
        finalCloIds = cloIds.map(String);
      } else if (Array.isArray(component?.cloIds) && component.cloIds.length > 0) {
        finalCloIds = component.cloIds.map(String);
      }

      // It's okay if cloIds is empty; the CLO service will just ignore this assessment.
      normalized.push({
        courseId: cid,
        studentId: sid,
        componentId: componentId || null, // optional; not required by schema
        assessmentName: finalAssessmentName,
        score,
        totalMarks: finalTotalMarks,
        cloIds: finalCloIds,
        part: finalPart,
      });
    }

    // Bulk upsert by (courseId, studentId, assessmentName) – matches compound index
    const ops = normalized.map(
      ({
        courseId,
        studentId,
        assessmentName,
        score,
        totalMarks,
        cloIds,
        part,
        componentId,
      }) => ({
        updateOne: {
          filter: { courseId, studentId, assessmentName },
          update: {
            $set: {
              courseId,
              studentId,
              assessmentName,
              score,
              totalMarks,
              cloIds,
              part,
              ...(componentId ? { componentId } : {}),
            },
          },
          upsert: true,
        },
      })
    );

    const result = await AssessmentScore.bulkWrite(ops, {
      ordered: false,
      session,
    });

    await session.commitTransaction();

    // CLO recalculation after DB commit
    const uniquePairs = new Map(); // key: "studentId_courseId" -> { studentId, courseId }
    normalized.forEach(({ studentId, courseId }) => {
      uniquePairs.set(`${studentId}_${courseId}`, { studentId, courseId });
    });

    const recalculationResults = await Promise.allSettled(
      Array.from(uniquePairs.values()).map(({ studentId, courseId }) => {
        console.log("➡️ [ASSESSMENT SCORE] Triggering CLO recalculation for:", {
          studentId,
          courseId,
        });
        return recalculateCloScores(studentId, courseId);
      })
    );

    const failures = recalculationResults.filter((r) => r.status === "rejected");

    if (failures.length > 0) {
      console.error(
        `❌ [ASSESSMENT SCORE] CLO recalculation failed for ${failures.length} student-course pair(s)`
      );
      return res.status(500).json({
        ok: false,
        message: "Scores saved but CLO recalculation failed",
        cloFailures: failures.length,
      });
    }

    return res.json({
      ok: true,
      message: "Scores saved and CLO scores updated successfully",
      data: result,
    });
  } catch (e) {
    console.error("❌ [ASSESSMENT SCORE] bulkUpsert failed:", e);
    await session.abortTransaction();
    return res
      .status(500)
      .json({ ok: false, message: "Save failed", error: e.message });
  } finally {
    session.endSession();
  }
};

/**
 * DELETE /api/assessment-scores/one
 * Body: { courseId, studentId, assessmentName }
 *
 * - Deletes a single assessment score for one student
 * - Then recalculates CLO scores for that student & course
 */
exports.removeOne = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { courseId, studentId, assessmentName } = req.body || {};

    if (!courseId || !studentId || !assessmentName) {
      await session.abortTransaction();
      return res.status(400).json({
        ok: false,
        message: "courseId, studentId and assessmentName are required",
      });
    }

    if (!isValidObjectId(courseId) || !isValidObjectId(studentId)) {
      await session.abortTransaction();
      return res
        .status(400)
        .json({ ok: false, message: "Invalid courseId or studentId" });
    }

    const del = await AssessmentScore.findOneAndDelete(
      { courseId, studentId, assessmentName },
      { session }
    );

    if (!del) {
      await session.abortTransaction();
      return res.json({ ok: true, message: "Nothing to delete" });
    }

    await session.commitTransaction();

    console.log("➡️ [ASSESSMENT SCORE] Recalculating CLO after delete:", {
      studentId,
      courseId,
    });
    await recalculateCloScores(studentId, courseId);

    return res.json({
      ok: true,
      message: "Score deleted and CLO scores updated",
      data: { _id: del._id },
    });
  } catch (e) {
    console.error("❌ [ASSESSMENT SCORE] removeOne failed:", e);
    await session.abortTransaction();
    return res
      .status(500)
      .json({ ok: false, message: "Delete failed", error: e.message });
  } finally {
    session.endSession();
  }
};

/**
 * POST /api/debug-clo-calculation
 * Body: { studentId, courseId }
 *
 * - Manually triggers recalculateCloScores and then reads back from CloScore
 *   to verify that things are stored correctly.
 */
exports.debugCloCalculation = async (req, res) => {
  try {
    const { studentId, courseId } = req.body;

    if (!studentId || !courseId) {
      return res.status(400).json({
        ok: false,
        message: "studentId and courseId required",
      });
    }

    if (!isValidObjectId(studentId) || !isValidObjectId(courseId)) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid studentId or courseId" });
    }

    console.log("🐞 [ASSESSMENT SCORE] Debug CLO calc for:", {
      studentId,
      courseId,
    });

    await recalculateCloScores(studentId, courseId);

    const dbResult = await CloScore.findOne({ studentId, courseId }).lean();

    if (!dbResult) {
      return res.status(500).json({
        ok: false,
        message:
          "CLO calculation ran but CloScore document was not found in DB",
      });
    }

    return res.json({
      ok: true,
      message: "CLO scores calculated and stored",
      data: dbResult,
    });
  } catch (error) {
    console.error("❌ [ASSESSMENT SCORE] debugCloCalculation failed:", error);
    return res
      .status(500)
      .json({ ok: false, error: error.message });
  }
};

/**
 * GET /api/assessment-scores/template
 * Query: { courseId, assessmentName }
 * Returns an Excel file with columns: RegistrationNumber, StudentName, Score, TotalMarks (optional)
 */
exports.getMarksTemplate = async (req, res) => {
  try {
    const { courseId, assessmentName } = req.query;

    if (!courseId) {
      return res.status(400).json({ ok: false, message: "courseId is required" });
    }

    // Get enrolled students
    const enrollments = await Enrollment.find({ courseId })
      .populate("studentId", "name registrationNumber userId")
      .lean();

    const data = [];
    for (const enrollment of enrollments) {
      const student = enrollment.studentId;
      if (!student) continue;

      const regNumber =
        student.registrationNumber || student.userId || "UNKNOWN";

      data.push({
        "RegistrationNumber": regNumber,
        "StudentName": student.name || "Unknown",
        "Score": "", // Empty for teacher to fill
        "TotalMarks": "" // Optional, can be filled or left empty if global total used
      });
    }

    // Sort by Registration Number for convenience
    data.sort((a, b) => a.RegistrationNumber.localeCompare(b.RegistrationNumber));

    // Create workbook and worksheet
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(data);

    // Set column widths
    const wscols = [
      { wch: 20 }, // RegistrationNumber
      { wch: 30 }, // StudentName
      { wch: 10 }, // Score
      { wch: 10 }, // TotalMarks
    ];
    ws["!cols"] = wscols;

    xlsx.utils.book_append_sheet(wb, ws, "Marks");

    // Generate buffer
    const buffer = xlsx.write(wb, { type: "buffer", bookType: "xlsx" });

    // Send as downloadable Excel file
    const safeName = (assessmentName || "Assessment").replace(/[^a-z0-9]/gi, "_");
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="marks_template_${safeName}.xlsx"`
    );
    res.send(buffer);

  } catch (e) {
    console.error("❌ [ASSESSMENT SCORE] getMarksTemplate failed:", e);
    res.status(500).json({ ok: false, message: "Failed to generate template" });
  }
};

/**
 * POST /api/assessment-scores/bulk-upload
 * Form-data: file (Excel), courseId, assessmentName, part, totalMarks, cloIds
 */
exports.bulkUploadMarks = async (req, res) => {
  // We'll use a transaction for safety
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { file } = req;
    const {
      courseId,
      assessmentName,
      part = "Theory",
      totalMarks: globalTotalMarks,
      cloIds: cloIdsRaw
    } = req.body;

    if (!file) {
      await session.abortTransaction();
      return res.status(400).json({ ok: false, message: "No file uploaded" });
    }

    if (!courseId || !assessmentName) {
      const fs = require("fs");
      if (file.path) fs.unlinkSync(file.path);
      await session.abortTransaction();
      return res.status(400).json({ ok: false, message: "courseId and assessmentName are required" });
    }

    // Parse CLO IDs from string/array
    let finalCloIds = [];
    if (cloIdsRaw) {
      if (Array.isArray(cloIdsRaw)) {
        finalCloIds = cloIdsRaw;
      } else if (typeof cloIdsRaw === 'string') {
        try {
          // Try JSON parse first, else comma split
          if (cloIdsRaw.startsWith('[')) {
            finalCloIds = JSON.parse(cloIdsRaw);
          } else {
            finalCloIds = cloIdsRaw.split(',').map(s => s.trim()).filter(Boolean);
          }
        } catch (e) {
          finalCloIds = [cloIdsRaw];
        }
      }
    }

    // Validate file type
    const originalName = file.originalname || "";
    if (!originalName.match(/\.(xlsx|xls)$/i)) {
      const fs = require("fs");
      if (file.path) fs.unlinkSync(file.path);
      await session.abortTransaction();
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
      if (file.path) fs.unlinkSync(file.path);
      await session.abortTransaction();
      return res.status(400).json({ ok: false, message: "Failed to read Excel file" });
    }

    // Clean up uploaded file
    if (file.path) fs.unlinkSync(file.path);

    // Get first sheet
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    // Convert to JSON
    const jsonData = xlsx.utils.sheet_to_json(worksheet);

    if (jsonData.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({ ok: false, message: "The uploaded file is empty" });
    }

    // Helper to find key case-insensitive
    const findKey = (obj, keyword) => {
      const keys = Object.keys(obj);
      return keys.find(k => k.toLowerCase().includes(keyword.toLowerCase()));
    };

    // Prepare student mapping
    const enrollments = await Enrollment.find({ courseId })
      .populate("studentId", "name userId registrationNumber username")
      .lean();

    if (!enrollments.length) {
      await session.abortTransaction();
      return res.status(404).json({
        ok: false,
        message: "No students enrolled in this course"
      });
    }

    // Map: registrationNumber/userId -> User._id (string)
    const regToUserId = new Map();
    for (const e of enrollments) {
      if (!e.studentId) continue;
      const stu = e.studentId;
      const uidStr = String(stu._id);

      if (stu.registrationNumber) regToUserId.set(String(stu.registrationNumber).toLowerCase(), uidStr);
      if (stu.userId) regToUserId.set(String(stu.userId).toLowerCase(), uidStr); // Fallback to userId field if regNum bad
      if (stu.username) regToUserId.set(String(stu.username).toLowerCase(), uidStr);
    }

    const errors = [];
    const normalizedData = [];
    const processedStudentIds = new Set();

    // Process rows
    jsonData.forEach((row, index) => {
      const rowNum = index + 2;

      const regKey = findKey(row, "Registration") || findKey(row, "Reg");
      // Also look for "StudentId" or "ID" if Reg fails, common mismatch
      const scoreKey = findKey(row, "Score") || findKey(row, "Mark") || findKey(row, "Obtained");
      const totalMarksKey = findKey(row, "Total");

      // Skip completely empty rows or header-check failures
      if (!regKey && !scoreKey) return;

      const regNumber = String(row[regKey] || "").trim();
      const scoreValStr = row[scoreKey];

      if (!regNumber) {
        if (scoreValStr !== undefined && scoreValStr !== "") {
          errors.push(`Row ${rowNum}: Missing registration number`);
        }
        return;
      }

      const studentId = regToUserId.get(regNumber.toLowerCase());
      if (!studentId) {
        errors.push(`Row ${rowNum}: Student '${regNumber}' not found in course`);
        return;
      }

      if (processedStudentIds.has(studentId)) {
        errors.push(`Row ${rowNum}: Duplicate entry for student '${regNumber}'`);
        return;
      }

      // Validate Score
      let score = undefined;
      if (scoreValStr !== undefined && scoreValStr !== "" && scoreValStr !== null) {
        score = Number(scoreValStr);
        if (!Number.isFinite(score) || score < 0) {
          errors.push(`Row ${rowNum}: Invalid score '${scoreValStr}'`);
          return;
        }
      } else {
        return; // Skip empty score
      }

      // Validate Total Marks
      let rowTotal = undefined;
      if (totalMarksKey && row[totalMarksKey]) {
        rowTotal = Number(row[totalMarksKey]);
      }

      let finalRowTotal = rowTotal;
      if (!Number.isFinite(finalRowTotal) || finalRowTotal <= 0) {
        finalRowTotal = globalTotalMarks ? Number(globalTotalMarks) : undefined;
      }

      if (!Number.isFinite(finalRowTotal) || finalRowTotal <= 0) {
        errors.push(`Row ${rowNum}: Missing valid Total Marks for student '${regNumber}'`);
        return;
      }

      if (score > finalRowTotal) {
        errors.push(`Row ${rowNum}: Score (${score}) cannot exceed Total Marks (${finalRowTotal})`);
        return;
      }

      processedStudentIds.add(studentId);
      normalizedData.push({
        courseId,
        studentId,
        assessmentName,
        score,
        totalMarks: finalRowTotal,
        part,
        cloIds: finalCloIds
      });
    });

    if (errors.length > 0) {
      await session.abortTransaction();
      return res.status(400).json({
        ok: false,
        message: `Validation failed with ${errors.length} error(s):\n${errors.slice(0, 10).join('\n')}${errors.length > 10 ? '\n...' : ''}`
      });
    }

    if (normalizedData.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({ ok: false, message: "No valid marks found to upload" });
    }

    // Perform Upserts
    const ops = normalizedData.map(d => ({
      updateOne: {
        filter: { courseId: d.courseId, studentId: d.studentId, assessmentName: d.assessmentName },
        update: { $set: d },
        upsert: true
      }
    }));

    await AssessmentScore.bulkWrite(ops, { session });
    await session.commitTransaction();

    // Trigger CLO Recalculation
    const uniquePairs = new Map();
    normalizedData.forEach(({ studentId, courseId }) => {
      uniquePairs.set(`${studentId}_${courseId}`, { studentId, courseId });
    });

    const recalculationResults = await Promise.allSettled(
      Array.from(uniquePairs.values()).map(({ studentId, courseId }) =>
        recalculateCloScores(studentId, courseId)
      )
    );

    const failures = recalculationResults.filter((r) => r.status === "rejected");
    if (failures.length > 0) {
      return res.json({
        ok: true,
        message: "Marks uploaded successfully, but some CLO recalculations failed.",
        warning: true
      });
    }

    return res.json({
      ok: true,
      message: `Successfully uploaded marks for ${normalizedData.length} students`
    });

  } catch (e) {
    console.error("❌ [ASSESSMENT SCORE] bulkUploadMarks failed:", e);
    if (session.inTransaction()) await session.abortTransaction();
    res.status(500).json({ ok: false, message: "Failed to process bulk upload", error: e.message });
  } finally {
    session.endSession();
  }
};
