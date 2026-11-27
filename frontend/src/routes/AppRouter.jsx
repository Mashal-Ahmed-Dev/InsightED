import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import LoginForm from "../components/LoginForm";
import ForgotPassword from "../pages/ForgotPassword";
import ResetPassword from "../pages/ResetPassword";

// Dashboards
import MasterAdminDashboard from "../pages/Dashboards/MasterAdmin/MasterAdminDashboard";
import AdminDashboard from "../pages/Dashboards/Admin/AdminDashboard";
import TeacherDashboard from "../pages/Dashboards/Teacher/TeacherDashboard";
import StudentDashboard from "../pages/Dashboards/Student/StudentDashboard";

// Map roles to dashboard routes
const roleDashboardMap = {
  master: "/master-dashboard",
  admin: "/admin-dashboard",
  teacher: "/teacher-dashboard",
  student: "/student-dashboard",
};

export default function AppRouter() {
  const { loggedIn, role } = useSelector((state) => state.auth);

  // DEBUG: log auth state
  console.log("Redux auth state:", { loggedIn, role });

  // Determine target dashboard path
  const dashboardPath = roleDashboardMap[role] || "/";

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Route */}
        <Route
          path="/"
          element={loggedIn ? <Navigate to={dashboardPath} replace /> : <LoginForm />}
        />

        {/* Protected Routes */}
        <Route
          path="/master-dashboard"
          element={loggedIn && role === "master" ? <MasterAdminDashboard /> : <Navigate to="/" replace />}
        />
        <Route
          path="/admin-dashboard"
          element={loggedIn && role === "admin" ? <AdminDashboard /> : <Navigate to="/" replace />}
        />
        <Route
          path="/teacher-dashboard"
          element={loggedIn && role === "teacher" ? <TeacherDashboard /> : <Navigate to="/" replace />}
        />
        <Route
          path="/student-dashboard"
          element={loggedIn && role === "student" ? <StudentDashboard /> : <Navigate to="/" replace />}
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Catch-all */}
        <Route
          path="*"
          element={loggedIn ? <Navigate to={dashboardPath} replace /> : <Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
