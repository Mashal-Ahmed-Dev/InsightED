
const mongoose = require("mongoose");
const AssessmentComponent = require("../models/AssessmentComponent");
const Course = require("../models/Course");


const PRESETS = {
  standard: [
    { name: "Quiz",       weight: 15, maxScore: 100 },
    { name: "Assignment", weight: 10, maxScore: 100 },
    { name: "Midterm",    weight: 25, maxScore: 100 },
    { name: "Final",      weight: 50, maxScore: 100 }, 
  ],
  lab: [
    { name: "Lab Final",           weight: 60, maxScore: 100 },
    { name: "Assignment",          weight: 20, maxScore: 100 },
    { name: "Graded Lab Activity", weight: 20, maxScore: 100 },
  ],
};


exports.list = async (req, res) => {
  try {
    const { courseId } = req.query;
    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Valid courseId is required" });
    }
    const rows = await AssessmentComponent.find({ courseId }).sort({ createdAt: 1 }).lean();
    return res.json({ ok: true, data: rows });
  } catch (e) {
    console.error("components.list error:", e);
    return res.status(500).json({ ok: false, message: "Failed to load components" });
  }
};


exports.create = async (req, res) => {
  try {
    let { courseId, name, weight, maxScore } = req.body;

    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Valid courseId is required" });
    }
    name = String(name || "").trim();
    weight = Number(weight);
    maxScore = maxScore == null ? 100 : Number(maxScore);

    if (!name) return res.status(400).json({ ok: false, message: "Name is required" });
    if (!(weight >= 0 && weight <= 100)) return res.status(400).json({ ok: false, message: "Weight must be 0..100" });
    if (!(maxScore >= 1 && maxScore <= 1000)) return res.status(400).json({ ok: false, message: "maxScore must be 1..1000" });

    const course = await Course.findById(courseId).lean();
    if (!course) return res.status(404).json({ ok: false, message: "Course not found" });

    const [{ total = 0 } = {}] = await AssessmentComponent.aggregate([
      { $match: { courseId: new mongoose.Types.ObjectId(courseId) } },
      { $group: { _id: null, total: { $sum: "$weight" } } },
    ]);
    if (total + weight > 100) {
      return res.status(400).json({
        ok: false,
        message: `Total weight would exceed 100%. Current: ${total}%, adding: ${weight}%`,
      });
    }

    const doc = await AssessmentComponent.create({
      courseId,
      name,
      weight,
      maxScore,
      isActive: true, 
    });

    return res.status(201).json({ ok: true, message: "Component created", data: doc });
  } catch (e) {
    if (e?.code === 11000) {
      return res.status(409).json({ ok: false, message: "Component name already exists for this course" });
    }
    console.error("components.create error:", e);
    return res.status(400).json({ ok: false, message: "Create failed" });
  }
};


exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, message: "Invalid id" });
    }

    const existing = await AssessmentComponent.findById(id);
    if (!existing) return res.status(404).json({ ok: false, message: "Component not found" });

    const updates = {};
    if (req.body.name != null) updates.name = String(req.body.name).trim();
    if (req.body.weight != null) updates.weight = Number(req.body.weight);
    if (req.body.maxScore != null) updates.maxScore = Number(req.body.maxScore);
    if (req.body.isActive != null) updates.isActive = !!req.body.isActive;

    if (updates.weight != null && !(updates.weight >= 0 && updates.weight <= 100)) {
      return res.status(400).json({ ok: false, message: "Weight must be 0..100" });
    }
    if (updates.maxScore != null && !(updates.maxScore >= 1 && updates.maxScore <= 1000)) {
      return res.status(400).json({ ok: false, message: "maxScore must be 1..1000" });
    }

    if (updates.weight != null) {
      const [{ total = 0 } = {}] = await AssessmentComponent.aggregate([
        { $match: { courseId: existing.courseId, _id: { $ne: existing._id } } },
        { $group: { _id: null, total: { $sum: "$weight" } } },
      ]);
      if (total + updates.weight > 100) {
        return res.status(400).json({
          ok: false,
          message: `Total weight would exceed 100%. Current (others): ${total}%, new: ${updates.weight}%`,
        });
      }
    }

    Object.assign(existing, updates);
    await existing.save();

    return res.json({ ok: true, message: "Component updated", data: existing });
  } catch (e) {
    if (e?.code === 11000) {
      return res.status(409).json({ ok: false, message: "Component name already exists for this course" });
    }
    console.error("components.update error:", e);
    return res.status(400).json({ ok: false, message: "Update failed" });
  }
};


exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, message: "Invalid id" });
    }
    const del = await AssessmentComponent.findByIdAndDelete(id);
    if (!del) return res.status(404).json({ ok: false, message: "Component not found" });

    return res.json({ ok: true, message: "Component deleted", data: { _id: del._id } });
  } catch (e) {
    console.error("components.remove error:", e);
    return res.status(400).json({ ok: false, message: "Delete failed" });
  }
};


exports.bootstrapDefaults = async (req, res) => {
  try {
    const { courseId, preset } = req.body;

    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ ok: false, message: "Valid courseId is required" });
    }
    if (!preset || !PRESETS[preset]) {
      return res.status(400).json({ ok: false, message: 'preset must be "standard" or "lab"' });
    }

    const course = await Course.findById(courseId).lean();
    if (!course) return res.status(404).json({ ok: false, message: "Course not found" });

    const chosen = PRESETS[preset];
    const chosenTotal = chosen.reduce((s, d) => s + d.weight, 0);

    const [{ total: existingTotal = 0 } = {}] = await AssessmentComponent.aggregate([
      { $match: { courseId: new mongoose.Types.ObjectId(courseId) } },
      { $group: { _id: null, total: { $sum: "$weight" } } },
    ]);
    if (existingTotal > 0 && existingTotal + chosenTotal > 100) {
      return res.status(400).json({
        ok: false,
        message: `Cannot apply preset: existing total=${existingTotal}%, preset=${chosenTotal}%`,
      });
    }

 
    await AssessmentComponent.deleteMany({ courseId });
    const docs = await AssessmentComponent.insertMany(
      chosen.map((d) => ({
        courseId,
        name: d.name,
        weight: d.weight,
        maxScore: d.maxScore,
        isActive: true,
      }))
    );

    return res.status(201).json({ ok: true, message: `Preset "${preset}" applied`, data: docs });
  } catch (e) {
    console.error("components.bootstrap error:", e);
    return res.status(400).json({ ok: false, message: "Bootstrap failed" });
  }
};
