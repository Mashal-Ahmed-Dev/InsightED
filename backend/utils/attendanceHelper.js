// backend/utils/attendanceHelper.js
const Attendance = require("../models/Attendance");

async function computeAttendancePct(courseId, studentId) {
  const records = await Attendance.find({ courseId }).lean();
  if (!records || records.length === 0) return 0;

  let totalSessions = 0;
  let attendedSessions = 0;

  for (const rec of records) {
    const row = rec.rows?.find(
      (r) => String(r.studentId) === String(studentId)
    );
    if (!row) continue;

    totalSessions += 1;

    if (row.status === "present") {
      attendedSessions += 1;
    }
  }

  if (totalSessions === 0) return 0;
  return (attendedSessions / totalSessions) * 100;
}

module.exports = {
  computeAttendancePct,
};
