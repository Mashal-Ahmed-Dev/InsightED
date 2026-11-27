
// backend/models/Enrollment.js
const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    courseId:  { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  },
  { timestamps: true, versionKey: false }
);

// enforce one enrollment per (student, course)
enrollmentSchema.index(
  { studentId: 1, courseId: 1 },
  { unique: true, partialFilterExpression: { studentId: { $exists: true }, courseId: { $exists: true } } }
);

// export a real Mongoose model (guarded for hot-reload)
module.exports =
  mongoose.models.Enrollment || mongoose.model("Enrollment", enrollmentSchema);
