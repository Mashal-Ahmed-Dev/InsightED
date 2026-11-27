const mongoose = require("mongoose");

const cloSchema = new mongoose.Schema({
  cloId: { type: String, required: true }, // Format: CL-1, CL-2, etc.
  description: { type: String, required: true },
  bloom: { type: String, required: true }, // Remembering, Understanding, etc.
  graduateAttributes: [{ type: String, required: true }] // Array of GA IDs or names
});

const courseCloSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, unique: true },
  courseCode: { type: String, required: true },
  courseName: { type: String, required: true },
  department: { type: String, required: true },
  theoryClos: [cloSchema],
  labClos: [cloSchema],
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Compound unique index for theoryClos.cloId per course
courseCloSchema.index({ courseId: 1, "theoryClos.cloId": 1 }, { unique: true });

// Compound unique index for labClos.cloId per course
courseCloSchema.index({ courseId: 1, "labClos.cloId": 1 }, { unique: true });

module.exports = mongoose.model("CourseClo", courseCloSchema);
