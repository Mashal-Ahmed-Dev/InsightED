require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const programRoutes = require("./routes/programRoutes");
const programObjectiveRoutes = require("./routes/programObjectiveRoutes");
const programGARoutes = require("./routes/programGARoutes");
const courseRoutes = require("./routes/courseRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const cloRoutes = require("./routes/cloRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const mlAdminRoutes = require("./routes/mlAdminRoutes");

const teacherCourseRoutes = require('./routes/teacherCourseRoutes');
const courseExtrasRoutes = require('./routes/courseExtrasRoutes');
const teacherReportRoutes = require("./routes/teacherReportRoutes");
const reportRoutes = require("./routes/reportRoutes");

connectDB();
const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: ["http://localhost:5173", "http://10.253.34.155:5173"], // Vite frontend URLs
    credentials: true
}));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/programs", programRoutes);
app.use("/api/program-objectives", programObjectiveRoutes);
app.use("/api/graduate-attributes", programGARoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/assessment-components", require("./routes/assessmentComponentRoutes"));
app.use("/api/assessment-scores", require("./routes/assessmentScoreRoutes"));
app.use("/api/attendance", attendanceRoutes);
app.use("/api", cloRoutes);

app.use('/api', require('./routes/teacherCourseRoutes'));
app.use('/api', require('./routes/courseExtrasRoutes'));


app.use("/api/admin", mlAdminRoutes);

app.use('/api', require('./routes/studentDashboardRoutes'));
app.use("/api/teacher/reports", reportRoutes);
app.use("/api/teacher/reports", teacherReportRoutes);
app.use("/api/obe-graph", require("./routes/obeGraphRoutes"));




// forcing restart for verify 3
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));



