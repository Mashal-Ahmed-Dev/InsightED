
const mongoose = require("mongoose");

/* -----------------------------------------------
   SHAP Explanation schemas
------------------------------------------------ */
const topContributionSchema = new mongoose.Schema(
  {
    feature: { type: String, required: true },
    shapValue: { type: Number, default: null },
    effectDescription: { type: String, default: null },
  },
  { _id: false }
);

const explanationSchema = new mongoose.Schema(
  {
    reasoningText: { type: String, default: null },
    topContributions: { type: [topContributionSchema], default: [] },
  },
  { _id: false }
);

/* -----------------------------------------------
   Intervention schema (rules-based engine)
------------------------------------------------ */
const interventionSchema = new mongoose.Schema(
  {
    issueTag: { type: String, required: true },
    actions: { type: [String], default: [] },
  },
  { _id: false }
);

/* -----------------------------------------------
   CLO Score Item
------------------------------------------------ */
const cloScoreItemSchema = new mongoose.Schema({
  cloId: { type: String, required: true },
  cloCode: { type: String, required: true },
  description: { type: String, required: true },
  bloom: { type: String },
  graduateAttributes: [{ type: String }],
  part: { type: String, enum: ["Theory", "Lab"], required: true },
  score: { type: Number, required: true, min: 0, max: 100 },

  mlPrediction: {
    prediction: { type: Boolean, default: null },
    probability: { type: Number, default: null },
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high", "critical", null],
      default: null,
    },
    recommendation: { type: String, default: null },

    explanation: {
      type: explanationSchema,
      default: null,
    },

    interventions: {
      type: [interventionSchema],
      default: [],
    },
  },
  // teacher-assigned interventions for this CLO
  teacherInterventions: {
    type: [String],
    default: [],
  },
});

/* -----------------------------------------------
   Main model: One doc per student per course
------------------------------------------------ */
const cloScoreSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    cloScores: [cloScoreItemSchema],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Unique pair: one entry per course per student
cloScoreSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

module.exports =
  mongoose.models.CloScore ||
  mongoose.model("CloScore", cloScoreSchema, "closcores");
