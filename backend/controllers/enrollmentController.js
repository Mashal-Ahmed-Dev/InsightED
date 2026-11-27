
// backend/controllers/enrollmentController.js
const mongoose = require("mongoose");
const fs = require("fs");
const xlsx = require("xlsx");

const Enrollment = require("../models/Enrollment");
const User = require("../models/User");
const Course = require("../models/Course");
const Student = require("../models/Student"); // for registrationNumber → userId

console.log("[enrollmentController] Model checks:", {
  hasFind: typeof Enrollment?.find === "function",
  hasCreate: typeof Enrollment?.create === "function",
  modelName: Enrollment?.modelName,
});

// ---------- Helpers for bulk parsing ----------

function normalizeHeader(header) {
  if (!header) return "";
  const h = String(header).trim().toLowerCase().replace(/\s+|_/g, "");
  if (["coursecode", "code"].includes(h)) return "courseCode";
  if (["registrationnumber", "regno", "reg"].includes(h))
    return "registrationNumber";
  return h;
}

function parseEnrollmentBulkFile(buffer) {
  if (!buffer || !buffer.length) {
    throw new Error("Uploaded file is empty.");
  }

  const workbook = xlsx.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("No worksheet found in file.");
  }

  const sheet = workbook.Sheets[sheetName];

  const jsonRows = xlsx.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false,
  });

  if (jsonRows.length === 0) {
    throw new Error("File has no data rows.");
  }

  const rawHeaders = Object.keys(jsonRows[0] || {});
  const headerMap = rawHeaders.map((h) => normalizeHeader(h));
  const canonicalHeaders = headerMap;

  const rows = jsonRows.map((row) => {
    const obj = {};
    rawHeaders.forEach((rawHeader, idx) => {
      const key = headerMap[idx];
      obj[key] = row[rawHeader];
    });
    return obj;
  });

  return { headers: canonicalHeaders, rows };
}

// ---------- EXISTING CONTROLLERS ----------

exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const pipeline = [];

    // 1. Join with Students
    pipeline.push({
      $lookup: {
        from: "users",
        localField: "studentId",
        foreignField: "_id",
        as: "student",
      },
    });
    pipeline.push({ $unwind: { path: "$student", preserveNullAndEmptyArrays: true } });

    // 2. Join with Courses
    pipeline.push({
      $lookup: {
        from: "courses",
        localField: "courseId",
        foreignField: "_id",
        as: "course",
      },
    });
    pipeline.push({ $unwind: { path: "$course", preserveNullAndEmptyArrays: true } });

    // 3. Match Search Query (if any)
    if (search) {
      const regex = new RegExp(search, "i");
      pipeline.push({
        $match: {
          $or: [
            { "student.name": regex },
            { "student.username": regex }, // Often used as RegNo/Email
            { "course.title": regex },
            { "course.code": regex },
          ],
        },
      });
    }

    // 4. Facet for count and data
    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [{ $skip: skip }, { $limit: limitNum }],
      },
    });

    const [result] = await Enrollment.aggregate(pipeline);

    const data = result.data.map((doc) => ({
      _id: doc._id,
      studentId: doc.student, // Maintain structure populated structure
      courseId: doc.course,
    }));

    // Clean up nulls same as before, though regex match usually handles it
    const cleaned = data.filter((d) => d.studentId && d.courseId);

    const total = result.metadata[0]?.total || 0;

    return res.json({
      ok: true,
      data: cleaned,
      pagination: {
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        limit: limitNum,
      },
    });
  } catch (e) {
    console.error("Enrollments list error:", e);
    return res.status(500).json({
      ok: false,
      message: "Failed to load enrollments",
      debug: {
        name: e?.name,
        msg: e?.message,
        stack: e?.stack?.split("\n").slice(0, 3),
      },
    });
  }
};

exports.enroll = async (req, res) => {
  try {
    const { studentId, courseId } = req.body;

    if (!studentId || !courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "Missing studentId or courseId" });
    }
    if (
      !mongoose.Types.ObjectId.isValid(studentId) ||
      !mongoose.Types.ObjectId.isValid(courseId)
    ) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid studentId or courseId" });
    }

    const [student, course] = await Promise.all([
      User.findById(studentId).lean(),
      Course.findById(courseId).lean(),
    ]);

    if (!student)
      return res
        .status(404)
        .json({ ok: false, message: "Student not found" });
    if (student.role !== "student")
      return res
        .status(400)
        .json({ ok: false, message: "User is not a student" });
    if (!course)
      return res
        .status(404)
        .json({ ok: false, message: "Course not found" });

    let doc = await Enrollment.findOne({ studentId, courseId });
    if (!doc) {
      doc = await Enrollment.create({ studentId, courseId });
    }

    await doc.populate([
      { path: "studentId", select: "name username" },
      { path: "courseId", select: "title code" },
    ]);

    return res.status(201).json({
      ok: true,
      message: "Student enrolled successfully",
      data: doc,
    });
  } catch (e) {
    console.error("Enroll error:", e);
    const status = e?.code === 11000 ? 409 : 400;
    return res.status(status).json({
      ok: false,
      message:
        e?.code === 11000
          ? "Student is already enrolled in this course"
          : e?.message || "Enroll failed",
      debug: {
        name: e?.name,
        code: e?.code,
        keyValue: e?.keyValue,
        stack: e?.stack?.split("\n").slice(0, 3),
      },
    });
  }
};

exports.unenroll = async (req, res) => {
  try {
    const { studentId, courseId } = req.body;
    if (!studentId || !courseId) {
      return res
        .status(400)
        .json({ ok: false, message: "Missing studentId or courseId" });
    }
    if (
      !mongoose.Types.ObjectId.isValid(studentId) ||
      !mongoose.Types.ObjectId.isValid(courseId)
    ) {
      return res
        .status(400)
        .json({ ok: false, message: "Invalid studentId or courseId" });
    }

    const del = await Enrollment.findOneAndDelete({ studentId, courseId });
    if (!del)
      return res
        .status(404)
        .json({ ok: false, message: "Enrollment not found" });

    return res.json({
      ok: true,
      message: "Student unenrolled successfully",
      data: { _id: del._id },
    });
  } catch (e) {
    console.error("Unenroll error:", e);
    return res.status(400).json({
      ok: false,
      message: e?.message || "Unenroll failed",
      debug: { name: e?.name, msg: e?.message },
    });
  }
};

// ---------- NEW: BULK ENROLL STUDENTS (CSV / Excel) ----------

exports.bulkEnrollStudents = async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ ok: false, message: "File is required for bulk enrollment" });
  }

  const tempPath = req.file.path;

  try {
    const buffer = fs.readFileSync(tempPath);
    const { headers, rows } = parseEnrollmentBulkFile(buffer);

    const requiredHeaders = ["courseCode", "registrationNumber"];
    const missing = requiredHeaders.filter((h) => !headers.includes(h));
    if (missing.length > 0) {
      fs.unlink(tempPath, () => { });
      return res.status(400).json({
        ok: false,
        message:
          "Missing required columns: " +
          missing.join(", ") +
          ". Please use the provided template.",
      });
    }

    const results = [];
    let successCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const rowNumber = i + 2; // header row = 1
      const rawRow = rows[i];

      let { courseCode, registrationNumber } = rawRow;

      courseCode = (courseCode || "").toString().trim();
      registrationNumber = (registrationNumber || "").toString().trim();

      // Empty row
      if (!courseCode && !registrationNumber) {
        skippedCount++;
        results.push({
          row: rowNumber,
          status: "skipped",
          reason: "Empty row (no courseCode and no registrationNumber).",
        });
        continue;
      }

      const errors = {};
      if (!courseCode) errors.courseCode = "courseCode is required";
      if (!registrationNumber)
        errors.registrationNumber = "registrationNumber is required";

      if (Object.keys(errors).length > 0) {
        failedCount++;
        results.push({
          row: rowNumber,
          status: "failed",
          reason: "Validation error",
          errors,
        });
        continue;
      }

      try {
        const course = await Course.findOne({
          code: courseCode.toUpperCase(),
        }).lean();

        if (!course) {
          failedCount++;
          results.push({
            row: rowNumber,
            status: "failed",
            reason: `Course not found for code '${courseCode}'`,
          });
          continue;
        }

        const student = await Student.findOne({
          registrationNumber,
        }).lean();

        if (!student) {
          failedCount++;
          results.push({
            row: rowNumber,
            status: "failed",
            reason: `Student not found for registration '${registrationNumber}'`,
          });
          continue;
        }

        if (!student.userId) {
          failedCount++;
          results.push({
            row: rowNumber,
            status: "failed",
            reason:
              "Student record has no linked userId; cannot enroll",
          });
          continue;
        }

        const userId = student.userId;

        const existing = await Enrollment.findOne({
          studentId: userId,
          courseId: course._id,
        }).lean();

        if (existing) {
          skippedCount++;
          results.push({
            row: rowNumber,
            status: "skipped",
            reason: "Student already enrolled in this course",
            courseCode,
            registrationNumber,
          });
          continue;
        }

        await Enrollment.create({
          studentId: userId,
          courseId: course._id,
        });

        successCount++;
        results.push({
          row: rowNumber,
          status: "success",
          courseCode,
          registrationNumber,
        });
      } catch (errRow) {
        failedCount++;
        results.push({
          row: rowNumber,
          status: "failed",
          reason: errRow.message || "Unknown error",
        });
      }
    }

    fs.unlink(tempPath, () => { });

    const hasSuccess = successCount > 0;
    const message =
      hasSuccess && failedCount === 0
        ? `All ${successCount} enrollments created successfully.`
        : hasSuccess && failedCount > 0
          ? `Bulk enrollment completed: ${successCount} succeeded, ${failedCount} failed, ${skippedCount} skipped.`
          : `No enrollments were created. ${failedCount} rows failed, ${skippedCount} skipped.`;

    return res.status(hasSuccess ? 201 : 400).json({
      ok: hasSuccess,
      message,
      summary: {
        success: successCount,
        failed: failedCount,
        skipped: skippedCount,
        totalRows: rows.length,
      },
      results,
    });
  } catch (err) {
    console.error("bulkEnrollStudents error:", err);
    fs.unlink(tempPath, () => { });
    return res.status(500).json({
      ok: false,
      message: "Server error while processing bulk enrollments",
    });
  }
};
