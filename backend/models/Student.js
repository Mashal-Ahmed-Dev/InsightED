const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  registrationNumber: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  program: { type: String, required: true },
  department: { type: String, required: true },
  batch: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        return /^(Spring|Fall)-\d{4}$/.test(v);
      },
      message: 'Batch must be in format Spring-YYYY or Fall-YYYY'
    }
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

module.exports = mongoose.model("Student", studentSchema);
