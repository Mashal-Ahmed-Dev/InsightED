const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function(v) {
        return /^\d{5}-\d{7}-\d{1}$/.test(v);
      },
      message: 'CNIC must be in format 00000-0000000-0'
    }
  }, // CNIC format
  name: { type: String, required: true }, // full name
  username: { type: String, required: true, unique: true }, // email address used as username
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ["admin", "master", "student", "teacher"],
    required: true,
  },
  isActive: { type: Boolean, default: true }, // active/inactive account

  // Password reset fields
  resetPasswordToken: { type: String },
  resetPasswordExpire: { type: Date },
});

module.exports = mongoose.model("User", userSchema);
