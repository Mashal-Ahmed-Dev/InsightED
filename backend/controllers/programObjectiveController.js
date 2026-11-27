const ProgramObjective = require("../models/ProgramObjective");
const GraduateAttribute = require("../models/GraduateAttribute");
const CourseClo = require("../models/CourseClo");
const CloScore = require("../models/CloScore");

// GET /api/program-objectives/departments - fetch distinct departments with POs
const getDepartments = async (req, res) => {
  try {
    const departments = await ProgramObjective.distinct("department");
    res.json({ data: departments });
  } catch (error) {
    console.error("Error fetching departments:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/program-objectives/:department
const getProgramObjectives = async (req, res) => {
  try {
    const { department } = req.params;
    const objectives = await ProgramObjective.find({ department }).sort({ poId: 1 });
    res.json({ data: objectives });
  } catch (error) {
    console.error("Error fetching program objectives:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// POST /api/program-objectives
const createProgramObjective = async (req, res) => {
  try {
    const { poId, department, description } = req.body;

    // Validate no duplicate poId under the same department
    const duplicatePO = await ProgramObjective.findOne({ poId, department });
    if (duplicatePO) {
      return res.status(409).json({ error: "Duplicate PO ID under the same department" });
    }

    const newPO = new ProgramObjective({ poId, department, description });
    await newPO.save();

    res.status(201).json({
      message: "Program Objective created successfully",
      programObjective: newPO,
    });
  } catch (error) {
    console.error("Error creating program objective:", error);
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

// PUT /api/program-objectives/:poId
const updateProgramObjective = async (req, res) => {
  try {
    const { poId } = req.params;
    const { description, newPoId, department: newDepartment } = req.body;

    const po = await ProgramObjective.findOne({ poId });
    if (!po) {
      return res.status(404).json({ error: "Program Objective not found" });
    }

    // Determine new values for uniqueness check
    const updatedPoId = newPoId || po.poId;
    const updatedDepartment = newDepartment || po.department;

    // Check for uniqueness within the department if poId or department changes
    if (updatedPoId !== po.poId || updatedDepartment !== po.department) {
      const existingPO = await ProgramObjective.findOne({
        poId: updatedPoId,
        department: updatedDepartment,
      });
      if (existingPO) {
        return res.status(409).json({ error: "PO ID already exists in this department" });
      }
    }

    // Apply updates
    po.poId = updatedPoId;
    po.department = updatedDepartment;
    if (description) po.description = description;

    await po.save();

    res.json({
      message: "Program Objective updated successfully",
      programObjective: po,
    });
  } catch (error) {
    console.error("Error updating program objective:", error);
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

// DELETE /api/program-objectives/:poId
const deleteProgramObjective = async (req, res) => {
  try {
    const { poId } = req.params;

    // 1. Find the specific PO first to get its _id
    const po = await ProgramObjective.findOne({ poId });

    if (!po) {
      return res.status(404).json({ error: "Program Objective not found" });
    }

    // 2. Check for dependencies in GraduateAttribute
    // 'mappedPOs' stores ObjectIds
    const hasDependency = await GraduateAttribute.exists({ mappedPOs: po._id });

    if (hasDependency) {
      return res.status(409).json({
        error: "Cannot delete: This Program Objective is mapped to one or more Graduate Attributes.",
      });
    }

    // 3. Proceed to delete
    await po.deleteOne();

    res.json({ message: "Program Objective deleted successfully" });
  } catch (error) {
    console.error("Error deleting program objective:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/program-objectives/report?department=<dept>
const getPOReport = async (req, res) => {
  try {
    const { department } = req.query;
    if (!department) {
      return res.status(400).json({ error: "Department is required" });
    }

    const deptRegex = { $regex: new RegExp(`^${department.trim()}$`, 'i') };

    // 1. Get all POs for department
    const pos = await ProgramObjective.find({ department: deptRegex }).sort({ poId: 1 }).lean();
    if (pos.length === 0) return res.json({ data: [] });

    // 2. Get all GAs for department (with mappedPOs)
    const gas = await GraduateAttribute.find({ department: deptRegex }).lean();

    // 3. Get all relevant course IDs and CLO scores
    const courseCloDocs = await CourseClo.find({ department: deptRegex }).select("courseId").lean();
    const courseIds = courseCloDocs.map(c => c.courseId);
    const allCloScores = await CloScore.find({ courseId: { $in: courseIds } }).lean();

    // 4. Calculate score for EACH GA
    const gaScoresMap = {}; // gaString -> score
    gas.forEach(ga => {
      const gaString = `GA-${ga.gaId}`;
      let total = 0;
      let count = 0;

      allCloScores.forEach(studentDoc => {
        studentDoc.cloScores.forEach(item => {
          if (item.graduateAttributes && item.graduateAttributes.includes(gaString)) {
            total += item.score;
            count++;
          }
        });
      });

      gaScoresMap[ga._id.toString()] = {
        score: count > 0 ? total / count : 0,
        hasData: count > 0
      };
    });

    // 5. Aggregate GA scores into PO scores
    const report = pos.map(po => {
      let totalGaScore = 0;
      let mappedGaCount = 0;
      let gaNames = [];

      gas.forEach(ga => {
        // If this GA maps to this PO
        if (ga.mappedPOs && ga.mappedPOs.some(m => m.toString() === po._id.toString())) {
          const gaStat = gaScoresMap[ga._id.toString()];
          if (gaStat.hasData) {
            totalGaScore += gaStat.score;
            mappedGaCount++;
          }
          gaNames.push(ga.graduateAttribute);
        }
      });

      return {
        poId: po.poId,
        description: po.description,
        score: mappedGaCount > 0 ? Number((totalGaScore / mappedGaCount).toFixed(2)) : 0,
        mappedGAs: gaNames
      };
    });

    res.json({ data: report });
  } catch (error) {
    console.error("Error generating PO report:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  getDepartments,
  getProgramObjectives,
  createProgramObjective,
  updateProgramObjective,
  deleteProgramObjective,
  getPOReport,
};
