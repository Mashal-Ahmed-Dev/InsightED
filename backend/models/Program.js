const mongoose = require("mongoose");

const programSchema = new mongoose.Schema({
  programId: { type: String, required: true, unique: true, trim: true },
  programName: { type: String, required: true, unique: true, trim: true },
  department: { type: String, enum: ["Department of Art and Design", "Department of Architecture", "Department of Biosciences", "Department of Computer Sciences", "Department of Electrical and Computer Engineering", "Department of Humanities", "Department of Mathematics"], required: true },
  level: { type: String, enum: ["Undergraduate", "Master", "PhD"], required: true },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  startingYear: { type: Number, required: true },
  semester: { type: String, enum: ["Fall", "Spring"], required: true },
}, { timestamps: true });

const Program = mongoose.model("Program", programSchema);

module.exports = Program;
