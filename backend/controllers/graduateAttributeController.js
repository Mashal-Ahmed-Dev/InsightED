const GraduateAttribute = require("../models/GraduateAttribute");
const CourseClo = require("../models/CourseClo");
const CloScore = require("../models/CloScore");
const Course = require("../models/Course");

// GET /api/graduate-attributes/departments - get distinct departments
const getDepartments = async (req, res) => {
  try {
    const departments = await GraduateAttribute.distinct("department");
    res.json({ data: departments });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/graduate-attributes?department=<department> - fetch all GAs for a department, populate mappedPOs
const getGraduateAttributes = async (req, res) => {
  try {
    const { department } = req.query;
    if (!department) {
      return res.status(400).json({ error: "Department is required" });
    }
    const departmentQuery = department.trim();
    const graduateAttributes = await GraduateAttribute.find({ department: { $regex: new RegExp(`^${departmentQuery}$`, 'i') } })
      .populate('mappedPOs', 'poId description')
      .sort({ gaId: 1 });
    res.json({ data: graduateAttributes });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

// POST /api/graduate-attributes - create a new GA
const createGraduateAttribute = async (req, res) => {
  try {
    const { department, gaId, graduateAttribute, description, mappedPOs } = req.body;
    const trimmedDept = department.trim();

    // Check for uniqueness (case-insensitive) of graduateAttribute
    const existingGAName = await GraduateAttribute.findOne({
      department: trimmedDept,
      graduateAttribute: { $regex: new RegExp(`^${graduateAttribute}$`, 'i') }
    });
    if (existingGAName) {
      return res.status(409).json({ error: "Graduate Attribute already exists for this department" });
    }

    // Check for uniqueness of gaId per department
    const existingGAId = await GraduateAttribute.findOne({
      department: trimmedDept,
      gaId: gaId
    });
    if (existingGAId) {
      return res.status(409).json({ error: "GA ID already exists for this department" });
    }

    const newGA = new GraduateAttribute({ department: trimmedDept, gaId, graduateAttribute, description, mappedPOs });
    await newGA.save();

    res.status(201).json({
      message: "Graduate Attribute created successfully",
      graduateAttribute: newGA,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") });
    }
    if (error.code === 11000) {
      return res.status(409).json({ error: "Graduate Attribute already exists for this department" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

// PUT /api/graduate-attributes/:id - update GA
const updateGraduateAttribute = async (req, res) => {
  try {
    const { id } = req.params;
    const { gaId, graduateAttribute, description, mappedPOs } = req.body;

    const ga = await GraduateAttribute.findById(id);
    if (!ga) {
      return res.status(404).json({ error: "Graduate Attribute not found" });
    }

    // Check uniqueness if graduateAttribute is being updated
    if (graduateAttribute && graduateAttribute !== ga.graduateAttribute) {
      const existingGAName = await GraduateAttribute.findOne({
        department: ga.department,
        graduateAttribute: { $regex: new RegExp(`^${graduateAttribute}$`, 'i') }
      });
      if (existingGAName) {
        return res.status(409).json({ error: "Graduate Attribute already exists for this department" });
      }
      ga.graduateAttribute = graduateAttribute;
    }

    // Check uniqueness if gaId is being updated
    if (gaId !== undefined && gaId !== ga.gaId) {
      const existingGAId = await GraduateAttribute.findOne({
        department: ga.department,
        gaId: gaId
      });
      if (existingGAId) {
        return res.status(409).json({ error: "GA ID already exists for this department" });
      }
      ga.gaId = gaId;
    }

    if (description) ga.description = description;
    if (mappedPOs) ga.mappedPOs = mappedPOs;

    await ga.save();

    res.json({
      message: "Graduate Attribute updated successfully",
      graduateAttribute: ga,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") });
    }
    if (error.code === 11000) {
      return res.status(409).json({ error: "Graduate Attribute already exists for this department" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

// DELETE /api/graduate-attributes/:id - delete GA
const deleteGraduateAttribute = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Find GA
    const ga = await GraduateAttribute.findById(id);
    if (!ga) {
      return res.status(404).json({ error: "Graduate Attribute not found" });
    }

    // 2. Check CourseClo dependency
    // Pattern "GA-{gaId}"
    const gaString = `GA-${ga.gaId}`;
    const hasDependency = await CourseClo.exists({
      $or: [
        { "theoryClos.graduateAttributes": gaString },
        { "labClos.graduateAttributes": gaString }
      ]
    });

    if (hasDependency) {
      return res.status(409).json({ error: "Cannot delete: This Graduate Attribute is mapped to one or more Course Learning Outcomes (CLOs)." });
    }

    // 3. Delete
    await ga.deleteOne();

    res.json({ message: "Graduate Attribute deleted successfully" });
  } catch (error) {
    console.error("Error deleting GA:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/graduate-attributes/report?department=<department>
const getGAReport = async (req, res) => {
  try {
    const { department } = req.query;
    if (!department) {
      return res.status(400).json({ error: "Department is required" });
    }

    // 1. Get all GAs for the department
    const gas = await GraduateAttribute.find({
      department: { $regex: new RegExp(`^${department.trim()}$`, 'i') }
    }).sort({ gaId: 1 }).lean();

    if (gas.length === 0) {
      return res.json({ data: [] });
    }

    // 2. Find all courses in this department
    const courses = await CourseClo.find({
      department: { $regex: new RegExp(`^${department.trim()}$`, 'i') }
    }).select("courseId").lean();

    const courseIds = courses.map(c => c.courseId);

    // 3. Get all CLO scores for these courses
    const allCloScores = await CloScore.find({
      courseId: { $in: courseIds }
    }).lean();

    // 4. Aggregate scores per GA
    // Formula: Sum of all CLO scores mapped to GA / Number of occurrences
    const report = gas.map(ga => {
      const gaString = `GA-${ga.gaId}`;
      let totalScore = 0;
      let count = 0;

      allCloScores.forEach(studentDoc => {
        studentDoc.cloScores.forEach(item => {
          if (item.graduateAttributes && item.graduateAttributes.includes(gaString)) {
            totalScore += item.score;
            count++;
          }
        });
      });

      return {
        gaId: ga.gaId,
        graduateAttribute: ga.graduateAttribute,
        score: count > 0 ? Number((totalScore / count).toFixed(2)) : 0,
        cloCount: count
      };
    });

    res.json({ data: report });
  } catch (error) {
    console.error("Error generating GA report:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  getDepartments,
  getGraduateAttributes,
  createGraduateAttribute,
  updateGraduateAttribute,
  deleteGraduateAttribute,
  getGAReport,
};
