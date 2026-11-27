const CourseClo = require("../models/CourseClo");
const Course = require("../models/Course");
const GraduateAttribute = require("../models/GraduateAttribute");

// GET /api/courses/:courseId/clos
exports.getClos = async (req, res) => {
  try {
    const { courseId } = req.params;
    const clos = await CourseClo.findOne({ courseId }).lean();
    if (!clos) {
      return res.json({ ok: true, data: { theoryClos: [], labClos: [] } });
    }
    res.json({ ok: true, data: clos });
  } catch (error) {
    res.status(500).json({ ok: false, message: "Failed to fetch CLOs" });
  }
};

// POST /api/courses/:courseId/clos
exports.createClo = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { type, cloId, description, bloom, graduateAttributes, department } = req.body; // type: 'theory' or 'lab'

    if (!type || !cloId || !description || !bloom || !graduateAttributes || graduateAttributes.length === 0 || !department) {
      return res.status(400).json({ ok: false, message: "All fields are required" });
    }

    if (!['theory', 'lab'].includes(type)) {
      return res.status(400).json({ ok: false, message: "Type must be 'theory' or 'lab'" });
    }

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ ok: false, message: "Course not found" });
    }

    let closDoc = await CourseClo.findOne({ courseId });
    if (!closDoc) {
      closDoc = new CourseClo({
        courseId,
        courseCode: course.code,
        courseName: course.title,
        department,
        theoryClos: [],
        labClos: []
      });
    }

    const array = type === 'theory' ? closDoc.theoryClos : closDoc.labClos;

    // Check for duplicate cloId
    if (array.some(clo => clo.cloId === cloId)) {
      return res.status(400).json({ ok: false, message: "CLO ID already exists for this course" });
    }

    array.push({ cloId, description, bloom, graduateAttributes });
    closDoc.updatedAt = new Date();
    await closDoc.save();

    res.status(201).json({ ok: true, message: "CLO created", data: closDoc });
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ ok: false, message: "Duplicate CLO ID" });
    } else {
      res.status(500).json({ ok: false, message: "Failed to create CLO" });
    }
  }
};

// PUT /api/courses/:courseId/clos/:cloId
exports.updateClo = async (req, res) => {
  try {
    const { courseId, cloId: oldCloId } = req.params;
    const { type, cloId: newCloId, description, bloom, graduateAttributes } = req.body;

    if (!type || !newCloId || !description || !bloom || !graduateAttributes || graduateAttributes.length === 0) {
      return res.status(400).json({ ok: false, message: "All fields are required" });
    }

    if (!['theory', 'lab'].includes(type)) {
      return res.status(400).json({ ok: false, message: "Type must be 'theory' or 'lab'" });
    }

    const closDoc = await CourseClo.findOne({ courseId });
    if (!closDoc) {
      return res.status(404).json({ ok: false, message: "CLOs not found for this course" });
    }

    const array = type === 'theory' ? closDoc.theoryClos : closDoc.labClos;
    const index = array.findIndex(clo => clo.cloId === oldCloId);
    if (index === -1) {
      return res.status(404).json({ ok: false, message: "CLO not found" });
    }

    // Check for duplicate newCloId if it's different
    if (newCloId !== oldCloId && array.some(clo => clo.cloId === newCloId)) {
      return res.status(400).json({ ok: false, message: "CLO ID already exists for this course" });
    }

    array[index] = { cloId: newCloId, description, bloom, graduateAttributes };
    closDoc.updatedAt = new Date();
    await closDoc.save();

    res.json({ ok: true, message: "CLO updated", data: closDoc });
  } catch (error) {
    res.status(500).json({ ok: false, message: "Failed to update CLO" });
  }
};

// DELETE /api/courses/:courseId/clos/:cloId
exports.deleteClo = async (req, res) => {
  try {
    const { courseId, cloId } = req.params;
    const { type } = req.body; // type: 'theory' or 'lab'

    if (!['theory', 'lab'].includes(type)) {
      return res.status(400).json({ ok: false, message: "Type must be 'theory' or 'lab'" });
    }

    const closDoc = await CourseClo.findOne({ courseId });
    if (!closDoc) {
      return res.status(404).json({ ok: false, message: "CLOs not found for this course" });
    }

    const array = type === 'theory' ? closDoc.theoryClos : closDoc.labClos;
    const index = array.findIndex(clo => clo.cloId === cloId);
    if (index === -1) {
      return res.status(404).json({ ok: false, message: "CLO not found" });
    }

    array.splice(index, 1);
    closDoc.updatedAt = new Date();
    await closDoc.save();

    res.json({ ok: true, message: "CLO deleted" });
  } catch (error) {
    res.status(500).json({ ok: false, message: "Failed to delete CLO" });
  }
};
