const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");

exports.getEnrollmentsWithStudent = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({})
      .populate({
        path: "studentId",
        model: "User",
        select: "_id name username userId",
      })
      .populate({
        path: "courseId",
        model: "Course",
        select: "code title description",
      })
      .lean();

    const userIds = enrollments
      .map((e) => e.studentId?._id)
      .filter(Boolean)
      .map((id) => String(id));

    if (userIds.length === 0) {
      return res.json({
        success: true,
        data: enrollments.map((e) => ({
          ...e,
          student: null,
        })),
      });
    }

    const students = await Student.find({
      userId: { $in: userIds },
    })
      .select("registrationNumber name userId")
      .lean();

    const studentByUserId = new Map(
      students.map((s) => [String(s.userId), s])
    );

    const enriched = enrollments.map((e) => {
      const userIdStr = e.studentId?._id ? String(e.studentId._id) : null;
      const student = userIdStr ? studentByUserId.get(userIdStr) : null;

      return {
        ...e,
        student: student
          ? {
              _id: student._id,
              name: student.name,
              registrationNumber: student.registrationNumber,
            }
          : null,
      };
    });

    res.json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    console.error("Failed to fetch enrollments with student info", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch enrollments with student info",
    });
  }
};
