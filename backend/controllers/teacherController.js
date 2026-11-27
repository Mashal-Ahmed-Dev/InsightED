
const Teacher = require("../models/Teacher");
const User = require("../models/User");
const Program = require("../models/Program");
const Assignment = require("../models/Assignment");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const { parseTabularFile } = require("../utils/parseTabularFile");

// -------------------- BULK UPLOAD CONSTANTS --------------------

// Required columns for teacher bulk upload
const TEACHER_REQUIRED_HEADERS = [
  "cnic",        // used as userId for both User & Teacher
  "name",
  "department",
  "designation",
  "program",
  "username",    // email
  "password",    // can be empty -> default
];

// Departments from Program model enum
const TEACHER_ALLOWED_DEPARTMENTS = [
  "Department of Art and Design",
  "Department of Architecture",
  "Department of Biosciences",
  "Department of Computer Sciences",
  "Department of Electrical and Computer Engineering",
  "Department of Humanities",
  "Department of Mathematics",
];

// Strong password rule (same as student)
const TEACHER_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// -------------------- GET /api/teachers --------------------
const getTeachers = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    let matchConditions = {};

    // Filter by status if provided
    if (status) {
      matchConditions["user.isActive"] = status === "active";
    }

    // Search across multiple fields
    if (search) {
      matchConditions.$or = [
        { name: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
        { designation: { $regex: search, $options: "i" } },
        { program: { $regex: search, $options: "i" } },
        { "user.username": { $regex: search, $options: "i" } },
      ];
    }

    const teachers = await Teacher.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "userId",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: matchConditions },
      {
        $project: {
          _id: "$user._id",
          userId: 1,
          name: 1,
          department: 1,
          designation: 1,
          program: 1,
          username: "$user.username",
          role: "$user.role",
          status: {
            $cond: {
              if: "$user.isActive",
              then: "active",
              else: "inactive",
            },
          },
        },
      },
      {
        $sort: { _id: -1 }, // Sort by newest created first
      },
      {
        $skip: (page - 1) * limit,
      },
      {
        $limit: parseInt(limit),
      },
    ]);

    const totalTeachers = await Teacher.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "userId",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: matchConditions },
      { $count: "total" },
    ]);

    const total = totalTeachers.length > 0 ? totalTeachers[0].total : 0;
    const totalPages = Math.ceil(total / limit);

    res.json({
      teachers,
      totalTeachers: total,
      currentPage: parseInt(page),
      totalPages,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -------------------- POST /api/teachers --------------------
const createTeacher = async (req, res) => {
  try {
    const { cnic, name, department, designation, program, username, password, isActive } =
      req.body;

    console.log("createTeacher payload:", { cnic, name, department, designation, program, username, isActive });

    // Check for duplicates
    const existingUser = await User.findOne({
      $or: [{ username }, { userId: cnic }],
    });
    if (existingUser) {
      console.log("createTeacher duplicate found:", existingUser);
      const errors = {};
      if (existingUser.username === username) {
        errors.username = "Email already exists";
      }
      if (existingUser.userId === cnic) {
        errors.cnic = "CNIC already exists";
      }
      return res.status(400).json({ errors: Object.values(errors) });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      userId: cnic,
      name,
      username,
      passwordHash,
      role: "teacher",
      isActive: isActive !== undefined ? isActive : true,
    });

    const savedUser = await user.save();
    console.log("createTeacher user saved:", savedUser._id);

    // Create teacher
    const teacher = new Teacher({
      userId: cnic,
      name,
      department,
      designation,
      program,
    });

    const savedTeacher = await teacher.save();
    console.log("createTeacher teacher saved:", savedTeacher._id);

    res.status(201).json({
      message: "Teacher created successfully",
      teacher: savedTeacher,
      user: savedUser,
    });
  } catch (error) {
    console.error("createTeacher error:", error);
    if (error.name === "ValidationError") {
      const errors = {};
      Object.keys(error.errors).forEach((key) => {
        errors[key] = error.errors[key].message;
      });
      return res.status(400).json({ errors: Object.values(errors) });
    }
    res.status(500).json({ message: error.message });
  }
};

// -------------------- PUT /api/teachers/:userId --------------------
const updateTeacher = async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;

    // Find teacher
    const teacher = await Teacher.findOne({ userId });
    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    // Find user
    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update teacher fields
    const teacherFields = ["name", "department", "designation", "program"];
    teacherFields.forEach((field) => {
      if (updates[field] !== undefined) {
        teacher[field] = updates[field];
      }
    });
    await teacher.save();

    // Update user fields
    if (updates.username !== undefined) {
      user.username = updates.username;
    }
    if (updates.password) {
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(updates.password, salt);
    }
    if (updates.isActive !== undefined) {
      user.isActive = updates.isActive;
    }
    await user.save();

    res.json({
      message: "Teacher updated successfully",
      teacher,
      user,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const errors = {};
      Object.keys(error.errors).forEach((key) => {
        errors[key] = error.errors[key].message;
      });
      return res.status(400).json({ errors: Object.values(errors) });
    }
    res.status(500).json({ message: error.message });
  }
};

// -------------------- DELETE /api/teachers/:userId --------------------
const deleteTeacher = async (req, res) => {
  try {
    const { userId } = req.params;

    const teacher = await Teacher.findOne({ userId });
    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check for course assignments
    const hasAssignments = await Assignment.exists({ teacher: user._id });
    if (hasAssignments) {
      return res.status(409).json({
        message: "Cannot delete teacher: This teacher is assigned to one or more courses. Please unassign them first.",
      });
    }

    // Delete user
    await User.findOneAndDelete({ userId });

    // Delete teacher
    await Teacher.findOneAndDelete({ userId });

    res.json({ message: "Teacher and user deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -------------------- POST /api/teachers/bulk --------------------
const bulkCreateTeachers = async (req, res) => {
  try {
    // 1) Check file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "File is required (CSV or Excel, field name: file)",
      });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;

    // 2) Parse file (supports CSV + Excel)
    const { headers, rows } = parseTabularFile(filePath, originalName);

    if (!rows.length) {
      fs.unlink(filePath, () => { });
      return res.status(400).json({
        success: false,
        message: "File is empty.",
      });
    }

    // 3) Validate headers
    const missingHeaders = TEACHER_REQUIRED_HEADERS.filter(
      (h) => !headers.includes(h)
    );
    if (missingHeaders.length > 0) {
      fs.unlink(filePath, () => { });
      return res.status(400).json({
        success: false,
        message: `Missing required columns: ${missingHeaders.join(", ")}`,
      });
    }

    // 4) Load active programs from DB
    const activePrograms = await Program.find({ status: "Active" }).select(
      "programId programName"
    );
    const allowedPrograms = new Set(
      activePrograms.flatMap((p) =>
        [p.programId, p.programName]
          .filter(Boolean)
          .map((s) => s.toString().trim())
      )
    );

    const results = [];

    // 5) Process each row
    for (let index = 0; index < rows.length; index++) {
      const rowNumber = index + 2; // header is row 1
      const row = rows[index] || {};

      const {
        cnic,
        name,
        department,
        designation,
        program,
        username,
        password,
        status,
      } = row;

      // Skip fully empty rows
      if (
        !cnic &&
        !name &&
        !department &&
        !designation &&
        !program &&
        !username &&
        !password &&
        !status
      ) {
        results.push({
          row: rowNumber,
          status: "skipped",
          reason: "Empty row",
        });
        continue;
      }

      try {
        const errors = {};

        const cnicStr = (cnic || "").trim();
        const nameStr = (name || "").trim();
        const deptStr = (department || "").trim();
        const designationStr = (designation || "").trim();
        const programStr = (program || "").trim();
        const usernameStr = (username || "").trim();
        const passwordStr = password ? password.toString().trim() : "";

        // Status Normalization
        const statusStr = (status || "").trim().toLowerCase();
        const isActive = statusStr === "inactive" || statusStr === "false" ? false : true;

        // ---- Format validations ----

        // CNIC format
        if (!/^\d{5}-\d{7}-\d{1}$/.test(cnicStr)) {
          errors.cnic = "CNIC must be in format 00000-0000000-0";
        }

        // Email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(usernameStr)) {
          errors.username = "Invalid email format";
        }

        // Department must be one of Program enum values
        if (!TEACHER_ALLOWED_DEPARTMENTS.includes(deptStr)) {
          errors.department =
            "Invalid department. Must match one of the defined departments.";
        }

        // Program must exist in Program collection (programId or programName)
        if (!programStr) {
          errors.program = "program is required";
        } else if (!allowedPrograms.has(programStr)) {
          errors.program =
            "Invalid program. Must match an active Program's programId or programName.";
        }

        // Required fields (except password)
        const requiredFields = {
          cnic: cnicStr,
          name: nameStr,
          department: deptStr,
          designation: designationStr,
          program: programStr,
          username: usernameStr,
        };

        Object.keys(requiredFields).forEach((field) => {
          if (!requiredFields[field]) {
            errors[field] = `${field} is required`;
          }
        });

        // Password strength validation (if provided)
        if (passwordStr && !TEACHER_PASSWORD_REGEX.test(passwordStr)) {
          errors.password =
            "Password must be at least 8 characters with uppercase, lowercase, number, and special character";
        }

        if (Object.keys(errors).length > 0) {
          results.push({
            row: rowNumber,
            status: "failed",
            reason: "Validation error",
            errors,
          });
          continue;
        }

        // ---- Duplicate checks ----

        // User exists with same email or CNIC?
        const existingUser = await User.findOne({
          $or: [{ username: usernameStr }, { userId: cnicStr }],
        });
        if (existingUser) {
          results.push({
            row: rowNumber,
            status: "failed",
            reason: "User with this email or CNIC already exists",
          });
          continue;
        }

        // Teacher exists with same userId (CNIC)?
        const existingTeacher = await Teacher.findOne({ userId: cnicStr });
        if (existingTeacher) {
          results.push({
            row: rowNumber,
            status: "failed",
            reason: "Teacher with this CNIC already exists",
          });
          continue;
        }

        // ---- Final password decision ----
        const finalPassword =
          passwordStr && passwordStr.length > 0 ? passwordStr : "Temp@123";

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(finalPassword, salt);

        // Create User (login account)
        const user = await User.create({
          userId: cnicStr,
          name: nameStr,
          username: usernameStr,
          passwordHash,
          role: "teacher",
          isActive,
        });

        // Create Teacher (profile)
        await Teacher.create({
          userId: cnicStr, // string CNIC
          name: nameStr,
          department: deptStr,
          designation: designationStr,
          program: programStr,
        });

        results.push({
          row: rowNumber,
          status: "success",
        });
      } catch (err) {
        console.error("Error in bulkCreateTeachers row", rowNumber, err);
        results.push({
          row: rowNumber,
          status: "failed",
          reason: err.message,
        });
      }
    }

    // Remove uploaded file
    fs.unlink(filePath, () => { });

    return res.status(201).json({
      success: true,
      message: "Bulk teacher upload completed",
      results,
    });
  } catch (err) {
    console.error("bulkCreateTeachers error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error during bulk teacher upload",
    });
  }
};

// -------------------- EXPORTS --------------------
module.exports = {
  getTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  bulkCreateTeachers, // ⭐ new export
};
