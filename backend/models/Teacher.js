const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true }, // references User.userId
  name: { type: String, required: true },
  department: { type: String, required: true },
  designation: { type: String, required: true },
  program: { type: String, required: true },
});

module.exports = mongoose.model("Teacher", teacherSchema);
