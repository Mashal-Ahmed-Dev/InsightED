const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    totalCreditHours: { type: Number, required: true },
    courseType: { type: String, enum: ['Theory', 'Lab'], required: true },
    theoryCreditHours: { type: Number, required: true },
    labCreditHours: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);
