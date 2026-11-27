const mongoose = require("mongoose");

const programObjectiveSchema = new mongoose.Schema({
  poId: {
    type: String,
    required: true,
    match: /^PO-\d{2}$/,
  },
  department: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  },
}, { timestamps: true });

// Compound unique index to enforce unique poId per department
programObjectiveSchema.index({ poId: 1, department: 1 }, { unique: true });

module.exports = mongoose.model("ProgramObjective", programObjectiveSchema);
