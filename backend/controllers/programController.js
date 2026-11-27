const Program = require("../models/Program");

// GET /api/programs - fetch and filter by search term
const getPrograms = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { programId: new RegExp(search, "i") },
        { programName: new RegExp(search, "i") },
        { department: new RegExp(search, "i") },
      ];
    }

    const programs = await Program.find(filter).sort({ programName: 1 });

    res.json({
      data: programs,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

// POST /api/programs - create a new program
const createProgram = async (req, res) => {
  try {
    const { programId, programName, department, level, status, startingYear, semester } = req.body;

    // Check uniqueness for programId
    const existingProgramId = await Program.findOne({ programId });
    if (existingProgramId) {
      return res.status(409).json({ error: "Program ID already exists" });
    }

    // Check uniqueness for programName
    const existingProgramName = await Program.findOne({ programName: new RegExp(`^${programName}$`, "i") });
    if (existingProgramName) {
      return res.status(409).json({ error: "Program name already exists" });
    }

    const program = new Program({
      programId,
      programName,
      department,
      level,
      status,
      startingYear,
      semester,
    });

    await program.save();

    res.status(201).json({
      message: "Program created successfully",
      program,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

// PUT /api/programs/:id - update a program by id
const updateProgram = async (req, res) => {
  try {
    const program = await Program.findById(req.params.id);
    if (!program) {
      return res.status(404).json({ error: "Program not found" });
    }

    const { programId, programName, department, level, status, startingYear, semester } = req.body;

    // Check uniqueness for programId if changing
    if (programId && programId !== program.programId) {
      const exists = await Program.findOne({ programId });
      if (exists) {
        return res.status(409).json({ error: "Program ID already exists" });
      }
      program.programId = programId;
    }

    // Check uniqueness for programName if changing
    if (programName && programName !== program.programName) {
      const exists = await Program.findOne({ programName: new RegExp(`^${programName}$`, "i") });
      if (exists) {
        return res.status(409).json({ error: "Program name already exists" });
      }
      program.programName = programName;
    }

    if (department) program.department = department;
    if (level) program.level = level;
    if (status) program.status = status;
    if (startingYear) program.startingYear = startingYear;
    if (semester) program.semester = semester;

    await program.save();

    res.json({
      message: "Program updated successfully",
      program,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

// DELETE /api/programs/:id - delete a program by id
const deleteProgram = async (req, res) => {
  try {
    const deleted = await Program.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Program not found" });
    }

    res.json({ message: "Program deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/programs/departments - fetch distinct departments
const getDepartments = async (req, res) => {
  try {
    const departments = await Program.distinct("department");
    res.json({ data: departments });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  getPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
  getDepartments,
};
