
// backend/controllers/studentController.js
const mongoose = require("mongoose");
const Student = require("../models/Student");
const User = require("../models/User");
const Program = require("../models/Program");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const { parseTabularFile } = require("../utils/parseTabularFile");

// -------------------- BULK UPLOAD CONSTANTS --------------------

const REQUIRED_HEADERS = [
  "registrationNumber",
  "name",
  "program",
  "department",
  "batch",
  "username",
  "cnic",
  "password",
];

const ALLOWED_DEPARTMENTS = [
  "Department of Art and Design",
  "Department of Architecture",
  "Department of Biosciences",
  "Department of Computer Sciences",
  "Department of Electrical and Computer Engineering",
  "Department of Humanities",
  "Department of Mathematics",
];

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// -------------------- CRUD OPERATIONS --------------------

// GET /students
const getStudents = async (req, res) => {
  try {
    const { search, role, status, page = 1, limit = 10 } = req.query;

    let matchConditions = {};

    if (role) matchConditions["user.role"] = role;
    if (status) matchConditions["user.isActive"] = status === "active";

    if (search) {
      matchConditions.$or = [
        { registrationNumber: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
        { "user.username": { $regex: search, $options: "i" } },
      ];
    }

    const students = await Student.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: matchConditions },
      {
        $project: {
          registrationNumber: 1,
          name: 1,
          program: 1,
          department: 1,
          batch: 1,
          userId: "$user.userId",
          username: "$user.username",
          passwordHash: "$user.passwordHash",
          role: "$user.role",
          status: {
            $cond: { if: "$user.isActive", then: "active", else: "inactive" },
          },
        },
      },
      { $skip: (page - 1) * limit },
      { $limit: parseInt(limit) },
    ]);

    const totalStudents = await Student.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: matchConditions },
      { $count: "total" },
    ]);

    const total = totalStudents.length > 0 ? totalStudents[0].total : 0;

    res.json({
      students,
      totalStudents: total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /students/list
const getStudentsList = async (req, res) => {
  try {
    const students = await Student.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $match: { "user.role": "student", "user.isActive": true },
      },
      {
        $project: {
          _id: "$user._id",              // used as Enrollment.studentId
          name: "$user.name",
          username: "$user.username",
          registrationNumber: "$registrationNumber", // 🔹 add reg no for dropdown
        },
      },
    ]);

    res.json({ ok: true, data: students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /students
const createStudent = async (req, res) => {
  try {
    const {
      registrationNumber,
      name,
      program,
      department,
      batch,
      username,
      password,
      confirmPassword,
      cnic,
      isActive,
    } = req.body;

    const errors = {};

    // Validate Status (Optional but good for sanity)
    // if (isActive !== undefined && typeof isActive !== 'boolean') errors.status = "Invalid status";

    // ... validation ...

    if (!/^\d{5}-\d{7}-\d{1}$/.test(cnic))
      errors.cnic = "CNIC must be in format 00000-0000000-0";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(username)) errors.username = "Invalid email format";

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password))
      errors.password =
        "Password must be at least 8 characters with uppercase, lowercase, number, and special character";

    if (password !== confirmPassword)
      errors.confirmPassword = "Passwords do not match";

    if (!/^[A-Z]{2}\d{2}-[A-Z]{3}-\d{3}$/.test(registrationNumber))
      errors.registrationNumber =
        "Registration number must be in format AA00-AAA-000";

    if (!/^(Spring|Fall)-\d{4}$/.test(batch))
      errors.batch = "Batch must be in format Spring-YYYY or Fall-YYYY";

    if (!ALLOWED_DEPARTMENTS.includes(department))
      errors.department = "Invalid department";

    const programDoc = await Program.findOne({
      $or: [{ programId: program }, { programName: program }],
      status: "Active",
    });
    if (!programDoc) errors.program = "Program does not exist or is inactive";

    if (Object.keys(errors).length > 0)
      return res.status(400).json({ success: false, errors });

    // Duplicate user
    const existingUser = await User.findOne({
      $or: [{ username }, { userId: cnic }],
    });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        errors: { username: "Email or CNIC already exists" },
      });
    }

    const existingStudent = await Student.findOne({ registrationNumber });
    if (existingStudent)
      return res.status(400).json({
        success: false,
        errors: { registrationNumber: "Already exists" },
      });

    // Save
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      userId: cnic,
      name,
      username,
      passwordHash,
      role: "student",
      isActive: isActive !== undefined ? isActive : true,
    });

    const student = await Student.create({
      registrationNumber,
      name,
      program,
      department,
      batch,
      userId: user._id,
    });

    res.status(201).json({
      success: true,
      message: "Student created successfully",
      student,
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /students/:id
const updateStudent = async (req, res) => {
  // const session = await mongoose.startSession(); // Removed for standalone DB support
  try {
    const { id } = req.params;
    const {
      registrationNumber,
      name,
      program,
      department,
      batch,
      username,
      cnic,
      password,
      isActive,
    } = req.body;

    // 1. Fetch Existing Data
    const student = await Student.findById(id);
    if (!student) return res.status(404).json({ message: "Student not found" });

    const user = await User.findById(student.userId);
    if (!user) return res.status(404).json({ message: "Associated user account not found" });

    // 2. Validate Uniqueness (if changed)
    // Check Email (username)
    if (username && username !== user.username) {
      const distinctUser = await User.findOne({ username, _id: { $ne: user._id } });
      if (distinctUser) {
        return res.status(400).json({ errors: { username: "Email already exists" } });
      }
    }

    // Check CNIC (userId in User model)
    if (cnic && cnic !== user.userId) {
      const distinctCnic = await User.findOne({ userId: cnic, _id: { $ne: user._id } });
      if (distinctCnic) {
        return res.status(400).json({ errors: { cnic: "CNIC already exists" } });
      }
    }

    // Check Registration Number
    if (registrationNumber && registrationNumber !== student.registrationNumber) {
      const distinctReg = await Student.findOne({ registrationNumber, _id: { $ne: student._id } });
      if (distinctReg) {
        return res.status(400).json({ errors: { registrationNumber: "Registration Number already exists" } });
      }
    }

    // 3. Derive Department if Program Changed
    let newDepartment = department || student.department;
    if (program && program !== student.program) {
      // Try to find by ID first, then Name
      const progDoc = await Program.findOne({
        $or: [{ programId: program }, { programName: program }],
        status: "Active",
      });
      if (progDoc) {
        newDepartment = progDoc.department;
      }
    }

    // 4. Perform Update (Sequential, no transaction for standalone DB compatibility)
    // Update USER
    if (name) user.name = name;
    if (username) user.username = username;
    if (cnic) user.userId = cnic; // cnic is stored in userId field
    if (isActive !== undefined) user.isActive = isActive;

    if (password && password.trim() !== "") {
      if (!PASSWORD_REGEX.test(password)) {
        return res.status(400).json({ errors: { password: "Weak password" } });
      }
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(password, salt);
    }
    await user.save();

    // Update STUDENT
    if (registrationNumber) student.registrationNumber = registrationNumber;
    if (name) student.name = name;
    if (program) student.program = program;
    student.department = newDepartment; // Auto-derived or existing
    if (batch) student.batch = batch;

    await student.save();

    res.json({
      success: true,
      message: "Student updated successfully",
      data: student
    });

  } catch (error) {
    console.error("Update Student Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// DELETE /students/:id
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findById(id);
    if (!student)
      return res.status(404).json({ message: "Student not found" });

    await User.findByIdAndDelete(student.userId);
    await Student.findByIdAndDelete(id);

    res.json({ message: "Student and user deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -------------------- BULK UPLOAD --------------------
const bulkCreateStudents = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "File is required." });
    }

    const filePath = req.file.path;
    const { headers, rows } = parseTabularFile(
      filePath,
      req.file.originalname
    );

    if (!rows.length) {
      fs.unlink(filePath, () => { });
      return res
        .status(400)
        .json({ success: false, message: "File is empty." });
    }

    // Missing headers?
    const missing = REQUIRED_HEADERS.filter((h) => !headers.includes(h));
    if (missing.length > 0) {
      fs.unlink(filePath, () => { });
      return res.status(400).json({
        success: false,
        message: `Missing required columns: ${missing.join(", ")}`,
      });
    }

    // 1. Load context data (Programs)
    const programs = await Program.find({ status: "Active" }).select(
      "programId programName department"
    );

    // Create map for Name/ID -> Department
    const programToDept = {};
    programs.forEach(p => {
      programToDept[p.programId] = p.department;
      programToDept[p.programName] = p.department;
    });

    const allowedPrograms = new Set(Object.keys(programToDept));

    // 2. Bulk Lookup for Duplicates (Optimization)
    // Extract all identifiers to query DB once
    const allRegNos = rows
      .map((r) => r.registrationNumber?.trim())
      .filter((v) => v);
    const allUsernames = rows.map((r) => r.username?.trim()).filter((v) => v);
    const allCnics = rows.map((r) => r.cnic?.trim()).filter((v) => v);

    const [existingUsers, existingStudents] = await Promise.all([
      User.find({
        $or: [
          { username: { $in: allUsernames } },
          { userId: { $in: allCnics } },
        ],
      }).select("username userId"),
      Student.find({
        registrationNumber: { $in: allRegNos },
      }).select("registrationNumber"),
    ]);

    // Create Sets for O(1) lookup
    const existingUserSet = new Set([
      ...existingUsers.map((u) => u.username),
      ...existingUsers.map((u) => u.userId), // cnic
    ]);
    const existingStudentSet = new Set(
      existingStudents.map((s) => s.registrationNumber)
    );

    const results = [];
    const session = await mongoose.startSession();

    // Process rows
    for (let i = 0; i < rows.length; i++) {
      const rowNumber = i + 2;
      const row = rows[i];

      const {
        registrationNumber,
        name,
        program,
        department,
        batch,
        username,
        cnic,
        password,
        status,
      } = row || {};

      // Skip empty row
      if (
        !registrationNumber &&
        !name &&
        !program &&
        !department &&
        !batch &&
        !username &&
        !cnic &&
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

      // Validation
      const errors = {};
      const regNo = (registrationNumber || "").trim();
      const nameStr = (name || "").trim();
      const programStr = (program || "").trim();
      let deptStr = (department || "").trim(); // Will be overwritten
      const batchStr = (batch || "").trim();
      const usernameStr = (username || "").trim();
      const cnicStr = (cnic || "").trim();
      const passwordStr = password ? password.toString().trim() : "";

      // Status Normalization
      const statusStr = (status || "").trim().toLowerCase();
      const isActive = statusStr === "inactive" || statusStr === "false" ? false : true;

      if (!/^\d{5}-\d{7}-\d{1}$/.test(cnicStr))
        errors.cnic = "Invalid CNIC format";

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(usernameStr))
        errors.username = "Invalid email format";

      if (!/^[A-Z]{2}\d{2}-[A-Z]{3}-\d{3}$/.test(regNo))
        errors.registrationNumber = "Invalid registration number format";

      if (!/^(Spring|Fall)-\d{4}$/.test(batchStr))
        errors.batch = "Invalid batch format";

      // Program & Department Validation
      if (!allowedPrograms.has(programStr)) {
        errors.program = "Program does not exist or is inactive";
      } else {
        // Auto-derive department
        deptStr = programToDept[programStr];
      }

      // Duplicate Check against DB Set
      if (existingUserSet.has(usernameStr))
        errors.username = "Email already exists in system";
      if (existingUserSet.has(cnicStr))
        errors.cnic = "CNIC already exists in system";
      if (existingStudentSet.has(regNo))
        errors.registrationNumber = "Registration Number already exists";

      // Required fields (department removed as it is auto-derived)
      const required = {
        registrationNumber: regNo,
        name: nameStr,
        program: programStr,
        batch: batchStr,
        username: usernameStr,
        cnic: cnicStr,
      };
      Object.keys(required).forEach((f) => {
        if (!required[f]) errors[f] = `${f} is required`;
      });

      if (passwordStr && !PASSWORD_REGEX.test(passwordStr)) {
        errors.password = "Weak password";
      }

      if (Object.keys(errors).length > 0) {
        results.push({
          row: rowNumber,
          status: "failed",
          errors,
        });
        continue;
      }

      // Atomic Create
      session.startTransaction();
      try {
        const finalPassword = passwordStr || "Temp@123";
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(finalPassword, salt);

        // Create User
        const user = await User.create(
          [
            {
              userId: cnicStr,
              name: nameStr,
              username: usernameStr,
              passwordHash,
              role: "student",
              isActive,
            },
          ],
          { session }
        );

        // Create Student
        await Student.create(
          [
            {
              registrationNumber: regNo,
              name: nameStr,
              program: programStr,
              department: deptStr,
              batch: batchStr,
              userId: user[0]._id, // user is array when using create([], {session})
            },
          ],
          { session }
        );

        await session.commitTransaction();

        // Update sets to prevent subsequent rows from reusing these (intra-file duplicates)
        existingUserSet.add(usernameStr);
        existingUserSet.add(cnicStr);
        existingStudentSet.add(regNo);

        results.push({ row: rowNumber, status: "success" });
      } catch (err) {
        await session.abortTransaction();
        console.error("Row transaction failed:", err);

        // Extract meaningful message
        let reason = err.message;
        if (err.code === 11000) {
          reason = "Duplicate key error (already exists)";
        }

        results.push({
          row: rowNumber,
          status: "failed",
          reason,
        });
      }
    }

    await session.endSession();
    fs.unlink(filePath, () => { });

    res.status(201).json({
      success: true,
      message: "Bulk upload completed",
      results,
    });
  } catch (err) {
    console.error("Bulk Controller Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error during bulk upload",
    });
  }
};

// -------------------- EXPORTS --------------------
module.exports = {
  getStudents,
  getStudentsList,
  createStudent,
  updateStudent,
  deleteStudent,
  bulkCreateStudents,
};
