const mongoose = require("mongoose");

const graduateAttributeSchema = new mongoose.Schema({
  department: {
    type: String,
    required: true,
  },
  gaId: {
    type: Number,
    required: true,
  },
  graduateAttribute: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  },
  mappedPOs: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "ProgramObjective",
    required: true,
  }],
}, { timestamps: true });

// Compound unique index on department and graduateAttribute with case-insensitive collation
graduateAttributeSchema.index(
  { department: 1, graduateAttribute: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

// Custom validation to ensure at least one mappedPO
graduateAttributeSchema.pre('validate', function(next) {
  if (this.mappedPOs.length === 0) {
    this.invalidate('mappedPOs', 'At least one Program Objective must be mapped');
  }
  next();
});

module.exports = mongoose.model("GraduateAttribute", graduateAttributeSchema);
