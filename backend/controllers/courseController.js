
// backend/controllers/courseController.js
const Course = require("../models/Course");
const fs = require("fs");
const xlsx = require("xlsx");

/**
 * Normalize a header text to a canonical key
 * e.g. "Course Code", "course_code" → "code"
 */
function normalizeHeader(header) {
  if (!header) return "";
  const h = String(header).trim().toLowerCase().replace(/\s+|_/g, "");

  if (["title", "coursetitle", "name", "coursename"].includes(h)) return "title";
  if (["code", "coursecode"].includes(h)) return "code";
  if (["totalcredithours", "credithours", "ch", "totalch"].includes(h)) {
    return "totalCreditHours";
  }
  if (["coursetype", "type"].includes(h)) return "courseType";
  if (["theorycredithours", "theorych"].includes(h)) return "theoryCreditHours";
  if (["labcredithours", "labch"].includes(h)) return "labCreditHours";
  if (["description", "desc"].includes(h)) return "description";
  if (["isactive", "active", "status"].includes(h)) return "isActive";

  // Unknown → still keep it, but not required
  return h;
}

/**
 * Parse CSV or Excel buffer into:
 *   { headers: [canonical headers], rows: [ { ...rowObj } ] }
 */
function parseCourseBulkFile(buffer) {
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
    raw: false, // keep values as strings, we parse numbers ourselves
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

// ================== EXISTING CONTROLLERS (UNCHANGED) ==================

exports.getCourses = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const filter = search
      ? { $or: [{ title: new RegExp(search, "i") }, { code: new RegExp(search, "i") }] }
      : {};

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [courses, totalCourses] = await Promise.all([
      Course.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Course.countDocuments(filter),
    ]);

    // Handle backward compatibility for existing courses
    courses.forEach(course => {
      // Migrate old credits to totalCreditHours
      if (course.credits !== undefined && course.totalCreditHours === undefined) {
        course.totalCreditHours = course.credits;
        delete course.credits;
      }
      // Set defaults for new fields
      if (course.totalCreditHours === undefined) course.totalCreditHours = 3;
      if (course.courseType === undefined) course.courseType = 'Theory';
      if (course.theoryCreditHours === undefined) course.theoryCreditHours = course.totalCreditHours;
      if (course.labCreditHours === undefined) course.labCreditHours = 0;
      // Remove old fields
      if (course.instructor !== undefined) delete course.instructor;
    });

    res.json({
      ok: true,
      data: courses,
      pagination: {
        totalCourses,
        totalPages: Math.ceil(totalCourses / limitNum),
        currentPage: pageNum,
        limit: limitNum,
      },
    });
  } catch (error) {
    console.error("getCourses error:", error);
    res.status(500).json({ ok: false, message: "Failed to load courses" });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const { title, code, totalCreditHours, courseType, theoryCreditHours, labCreditHours: providedLabHours } = req.body;
    if (!title || !code || totalCreditHours == null || !courseType || theoryCreditHours == null) {
      return res.status(400).json({ ok: false, message: "All required fields must be provided" });
    }
    if (!['Theory', 'Lab'].includes(courseType)) {
      return res.status(400).json({ ok: false, message: "courseType must be 'Theory' or 'Lab'" });
    }
    let labCreditHours = providedLabHours;
    if (courseType === 'Theory') {
      labCreditHours = 0;
    } else if (providedLabHours == null) {
      return res.status(400).json({ ok: false, message: "labCreditHours is required for Lab courses" });
    }
    if (courseType === 'Theory' && labCreditHours !== 0) {
      return res.status(400).json({ ok: false, message: "For Theory courses, labCreditHours must be 0" });
    }
    // Validate code format
    if (!/^[A-Z]{3}\d{3}$/i.test(code)) {
      return res.status(400).json({ ok: false, message: "Course code must be in format AAA000 (3 letters followed by 3 digits)" });
    }
    // Validate credit hours sum
    const expectedTotal = theoryCreditHours + labCreditHours;
    if (totalCreditHours !== expectedTotal) {
      return res.status(400).json({ ok: false, message: "Total credit hours must equal theory credit hours + lab credit hours" });
    }
    // Check unique code
    const existing = await Course.findOne({ code });
    if (existing) {
      return res.status(400).json({ ok: false, message: "Course code must be unique" });
    }
    const payload = { ...req.body, labCreditHours };
    const doc = await Course.create(payload);
    res.status(201).json({ ok: true, message: "Course created", data: doc });
  } catch (error) {
    res.status(400).json({ ok: false, message: "Invalid course data" });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const { title, code, totalCreditHours, courseType, theoryCreditHours, labCreditHours: providedLabHours } = req.body;
    if (!title || !code || totalCreditHours == null || !courseType || theoryCreditHours == null) {
      return res.status(400).json({ ok: false, message: "All required fields must be provided" });
    }
    if (!['Theory', 'Lab'].includes(courseType)) {
      return res.status(400).json({ ok: false, message: "courseType must be 'Theory' or 'Lab'" });
    }
    let labCreditHours = providedLabHours;
    if (courseType === 'Theory') {
      labCreditHours = 0;
    } else if (providedLabHours == null) {
      return res.status(400).json({ ok: false, message: "labCreditHours is required for Lab courses" });
    }
    if (courseType === 'Theory' && labCreditHours !== 0) {
      return res.status(400).json({ ok: false, message: "For Theory courses, labCreditHours must be 0" });
    }
    // Validate code format
    if (!/^[A-Z]{3}\d{3}$/i.test(code)) {
      return res.status(400).json({ ok: false, message: "Course code must be in format AAA000 (3 letters followed by 3 digits)" });
    }
    // Validate credit hours sum
    const expectedTotal = theoryCreditHours + labCreditHours;
    if (totalCreditHours !== expectedTotal) {
      return res.status(400).json({ ok: false, message: "Total credit hours must equal theory credit hours + lab credit hours" });
    }
    // Check unique code excluding current
    const existing = await Course.findOne({ code, _id: { $ne: req.params.id } });
    if (existing) {
      return res.status(400).json({ ok: false, message: "Course code must be unique" });
    }
    const payload = { ...req.body, labCreditHours };
    const doc = await Course.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!doc) return res.status(404).json({ ok: false, message: "Course not found" });
    res.json({ ok: true, message: "Course updated", data: doc });
  } catch (error) {
    res.status(400).json({ ok: false, message: "Update failed" });
  }
};

const Enrollment = require("../models/Enrollment");

// ... (other exports remain unchanged)

exports.deleteCourse = async (req, res) => {
  try {
    const courseId = req.params.id;

    // Check for active enrollments
    const enrollmentCount = await Enrollment.countDocuments({ courseId });
    if (enrollmentCount > 0) {
      return res.status(400).json({
        ok: false,
        message: `Cannot delete course because ${enrollmentCount} student${enrollmentCount !== 1 ? 's are' : ' is'} enrolled in it.`
      });
    }

    const doc = await Course.findByIdAndDelete(courseId);
    if (!doc) return res.status(404).json({ ok: false, message: "Course not found" });

    res.json({ ok: true, message: "Course deleted" });
  } catch (err) {
    console.error("Delete course error:", err);
    res.status(500).json({ ok: false, message: "Delete failed due to server error" });
  }
};

// ================== NEW: BULK UPLOAD CONTROLLER ==================

exports.bulkUploadCourses = async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ ok: false, message: "File is required for bulk upload" });
  }

  const tempPath = req.file.path;

  try {
    const buffer = fs.readFileSync(tempPath);
    const { headers, rows } = parseCourseBulkFile(buffer);

    const requiredHeaders = [
      "title",
      "code",
      "totalCreditHours",
      "courseType",
      "theoryCreditHours",
    ];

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
      const rowNumber = i + 2; // row 1 is header in typical CSV/Excel
      const rawRow = rows[i];

      let {
        title,
        code,
        description,
        totalCreditHours,
        courseType,
        theoryCreditHours,
        labCreditHours,
        isActive,
      } = rawRow;

      // Normalize strings
      title = (title || "").toString().trim();
      code = (code || "").toString().trim();
      description = (description || "").toString().trim();
      courseType = (courseType || "").toString().trim();

      // Skip truly empty rows (no title + no code)
      if (!title && !code) {
        skippedCount++;
        results.push({
          row: rowNumber,
          status: "skipped",
          reason: "Empty row (no title and no code).",
        });
        continue;
      }

      const errors = {};

      // ---- Required fields ----
      if (!title) errors.title = "title is required";
      if (!code) errors.code = "code is required";
      if (!courseType) errors.courseType = "courseType is required";

      // ---- courseType normalisation & validation ----
      if (courseType) {
        const ct = courseType.toLowerCase();
        if (ct === "theory") courseType = "Theory";
        else if (ct === "lab") courseType = "Lab";
        else {
          errors.courseType = "courseType must be 'Theory' or 'Lab'";
        }
      }

      // ---- number parsing ----
      const total = totalCreditHours !== undefined && totalCreditHours !== ""
        ? Number(totalCreditHours)
        : NaN;
      const theory = theoryCreditHours !== undefined && theoryCreditHours !== ""
        ? Number(theoryCreditHours)
        : NaN;

      let lab =
        labCreditHours !== undefined && labCreditHours !== ""
          ? Number(labCreditHours)
          : null;

      if (!Number.isFinite(total)) {
        errors.totalCreditHours = "totalCreditHours must be a number";
      }
      if (!Number.isFinite(theory)) {
        errors.theoryCreditHours = "theoryCreditHours must be a number";
      }

      if (courseType === "Theory") {
        lab = 0;
      } else if (courseType === "Lab") {
        if (!Number.isFinite(lab)) {
          errors.labCreditHours =
            "labCreditHours must be a number for Lab courses";
        }
      }

      // ---- sum consistency: total = theory + lab ----
      if (
        Number.isFinite(total) &&
        Number.isFinite(theory) &&
        (courseType === "Theory" || Number.isFinite(lab))
      ) {
        const expectedTotal = theory + (lab || 0);
        if (total !== expectedTotal) {
          errors.totalCreditHours =
            "totalCreditHours must equal theoryCreditHours + labCreditHours";
        }
      }

      // ---- code format validation (reusing single-create rule) ----
      if (code && !/^[A-Z]{3}\d{3}$/i.test(code)) {
        errors.code =
          "Course code must be in format AAA000 (3 letters followed by 3 digits)";
      }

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

      // ---- check unique course code ----
      try {
        const existing = await Course.findOne({ code });
        if (existing) {
          failedCount++;
          results.push({
            row: rowNumber,
            status: "failed",
            reason: `Course code '${code}' already exists`,
          });
          continue;
        }
      } catch (findErr) {
        failedCount++;
        results.push({
          row: rowNumber,
          status: "failed",
          reason:
            "Failed to check existing course code: " +
            (findErr.message || findErr),
        });
        continue;
      }

      // ---- isActive handling ----
      let isActiveBool = true;
      if (typeof isActive === "string" && isActive.trim() !== "") {
        const val = isActive.trim().toLowerCase();
        if (["false", "0", "no", "inactive"].includes(val)) {
          isActiveBool = false;
        } else if (["true", "1", "yes", "active"].includes(val)) {
          isActiveBool = true;
        } else {
          // Unknown text → default true
          isActiveBool = true;
        }
      }

      const payload = {
        title,
        code,
        description,
        totalCreditHours: Number(total),
        courseType,
        theoryCreditHours: Number(theory),
        labCreditHours: Number(lab || 0),
        isActive: isActiveBool,
      };

      try {
        const doc = await Course.create(payload);
        successCount++;
        results.push({
          row: rowNumber,
          status: "success",
          courseId: doc._id,
          code: doc.code,
        });
      } catch (createErr) {
        failedCount++;
        results.push({
          row: rowNumber,
          status: "failed",
          reason: createErr.message || "Unknown database error",
        });
      }
    }

    fs.unlink(tempPath, () => { });

    const hasSuccess = successCount > 0;
    const hasFailure = failedCount > 0;

    const message =
      hasSuccess && !hasFailure
        ? `All ${successCount} courses uploaded successfully.`
        : hasSuccess && hasFailure
          ? `Bulk upload completed: ${successCount} succeeded, ${failedCount} failed, ${skippedCount} skipped.`
          : `No courses were uploaded. ${failedCount} rows failed, ${skippedCount} skipped.`;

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
    console.error("bulkUploadCourses error:", err);
    fs.unlink(tempPath, () => { });
    return res
      .status(500)
      .json({ ok: false, message: "Server error while processing file" });
  }
};
