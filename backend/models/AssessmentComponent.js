
const mongoose = require("mongoose");

const componentSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    name:     { type: String, required: true, trim: true, minlength: 2, maxlength: 64 },
    weight:   { type: Number, required: true, min: 0, max: 100 }, 
    maxScore: { type: Number, default: 100, min: 1, max: 1000 },
    isActive: { type: Boolean, default: true },
    cloIds: [{ type: String }],
  },
  { timestamps: true, versionKey: false }
);


componentSchema.index({ courseId: 1, name: 1 }, { unique: true });

module.exports =
  mongoose.models.AssessmentComponent ||
  mongoose.model("AssessmentComponent", componentSchema);
