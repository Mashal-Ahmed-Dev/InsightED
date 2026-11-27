// const mongoose = require("mongoose");

// const rowSchema = new mongoose.Schema(
//   {
//     studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
//     status: { type: String, enum: ["present", "absent"], default: "present" },
//     note: { type: String, trim: true, default: "" },
//   },
//   { _id: false }
// );

// const attendanceSchema = new mongoose.Schema(
//   {
//     courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },

//     date: { type: Date, required: true, index: true },
//     rows: { type: [rowSchema], default: [] },

//     updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
//   },
//   { timestamps: true, versionKey: false }
// );


// attendanceSchema.index({ courseId: 1, date: 1 }, { unique: true });

// module.exports =
//   mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
const mongoose = require("mongoose");

const rowSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["present", "absent"],
      default: "present",
    },
    note: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    // 🔹 Existing field – do NOT rename
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },

    // 🔹 Existing field – do NOT rename
    date: { type: Date, required: true, index: true },

    // 🔹 Existing rows – unchanged
    rows: { type: [rowSchema], default: [] },

    // 🔹 NEW: Theory / Lab
    // Optional, default Theory so old data still valid
    classType: {
      type: String,
      enum: ["Theory", "Lab"],
      default: "Theory",
    },

    // 🔹 NEW: class start & end time (store as simple strings like "09:00")
    startTime: {
      type: String,
      trim: true,
    },
    endTime: {
      type: String,
      trim: true,
    },

    // 🔹 NEW: description of topics covered
    description: {
      type: String,
      trim: true,
      default: "",
    },

    // 🔹 NEW: auto label e.g. "Class 1", "Class 2", "Lab 1"
    // We’ll populate this from the controller logic.
    sessionLabel: {
      type: String,
      trim: true,
    },

    // 🔹 Existing field – unchanged
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, versionKey: false }
);

// 🔹 Updated unique index – allows multiple sessions per day with different startTime/classType
// To support Class 1 at 09:00, Class 2 at 11:00, Lab 1 at 14:00 etc. on the same date
// IMPORTANT: You must drop the old index from MongoDB before this takes effect:
// db.attendances.dropIndex("courseId_1_date_1")
attendanceSchema.index({ courseId: 1, date: 1, startTime: 1, classType: 1 }, { unique: true });

module.exports =
  mongoose.models.Attendance ||
  mongoose.model("Attendance", attendanceSchema);
