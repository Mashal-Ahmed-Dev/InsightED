// backend/models/AssessmentPlan.js
const mongoose = require("mongoose");

const assessmentConfigSchema = new mongoose.Schema(
  {
    assessmentName: {
      type: String,
      required: true,
      trim: true,
    },
    part: {
      type: String,
      enum: ["Theory", "Lab"],
      required: true,
    },
    // Only mapping: which CLO codes this assessment contributes to
    // Example: ["CLO-1", "CLO-3"]
    cloIds: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  { _id: false }
);

const assessmentPlanSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      unique: true,
    },
    assessments: [assessmentConfigSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("AssessmentPlan", assessmentPlanSchema);
