const mongoose = require("mongoose");

const scoreSchema = new mongoose.Schema(
  {
    courseId:      { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    studentId:     { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assessmentName: { type: String, required: true }, // e.g., "Assignment1", "Quiz1", "Midterm"
    score:         { type: Number, required: true, min: 0, max: 1000 },
    totalMarks:    { type: Number, required: true, min: 1, max: 1000 },
    cloIds:        [{ type: String }], // Array of CLO IDs like ["CLO1", "CLO2"]
    part:          { type: String, enum: ["Theory", "Lab"], required: true }
  },
  { timestamps: true, versionKey: false }
);

// Compound index for unique scores per student per assessment
scoreSchema.index(
  { courseId: 1, studentId: 1, assessmentName: 1 },
  {
    unique: true,
    name: "courseId_1_studentId_1_assessmentName_1",
    partialFilterExpression: {
      courseId: { $exists: true },
      studentId: { $exists: true },
      assessmentName: { $exists: true },
    },
  }
);

// Index for faster queries by course and assessment
scoreSchema.index({ courseId: 1, assessmentName: 1 });

module.exports =
  mongoose.models.AssessmentScore ||
  mongoose.model("AssessmentScore", scoreSchema);