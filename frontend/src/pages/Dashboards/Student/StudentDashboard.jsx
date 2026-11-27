// StudentDashboard.jsx
import { useState } from "react";
import { LayoutDashboard, BookOpen, TrendingUp, Target } from "lucide-react";

import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import MyCourses from "./MyCourses";
import CourseDetail from "./CourseDetail";

const menuItems = [
  { key: "overview", label: "Dashboard", icon: LayoutDashboard },
  { key: "courses", label: "My Courses", icon: BookOpen },
];

export default function StudentDashboard() {
  const [selectedMenu, setSelectedMenu] = useState("overview");
  const [isOpen, setIsOpen] = useState(false);
  const [activeCourse, setActiveCourse] = useState(null);

  const handleCourseClick = (course) => {
    setActiveCourse(course);
    setSelectedMenu("courses");
  };

  const handleBackFromCourse = () => {
    setActiveCourse(null);
  };

  const renderMainContent = () => {
    if (activeCourse) {
      return (
        <CourseDetail
          course={activeCourse}
          onBack={handleBackFromCourse}
        />
      );
    }

    if (selectedMenu === "overview") {
      return (
        <div className="space-y-6">
          {/* Hero / welcome card */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome back 👋
            </h1>
            <p className="text-gray-600">
              This is your central hub for all courses, marks, attendance, and
              OBE insights. Start by opening{" "}
              <span className="font-medium text-indigo-600">My Courses</span> from the sidebar.
            </p>
          </div>

          {/* Info cards */}
          <div className="grid gap-6 md:grid-cols-3">
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <BookOpen className="h-6 w-6 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">My Courses</h2>
              </div>
              <p className="text-gray-600 text-sm">
                View all enrolled courses in one place and open any course for a
                detailed breakdown.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-emerald-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Marks & Attendance
                </h2>
              </div>
              <p className="text-gray-600 text-sm">
                Each course detail page has dedicated tabs for marks and
                attendance with clear summaries.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Target className="h-6 w-6 text-purple-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">OBE Insights</h2>
              </div>
              <p className="text-gray-600 text-sm">
                Understand how you are performing across CLOs with qualitative
                levels like Excellent and Good.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (selectedMenu === "courses") {
      return <MyCourses onCourseClick={handleCourseClick} />;
    }

    return <div>Select a page</div>;
  };

  return (
    <div className="h-screen bg-gradient-to-br from-blue-50 to-indigo-100">

      {/* App shell with sidebar + main content */}
      <div className="flex h-full">
        <Sidebar
          menuItems={menuItems}
          onSelect={(key) => {
            setSelectedMenu(key);
            if (key !== "courses") setActiveCourse(null);
          }}
          selectedMenu={selectedMenu}
          isOpen={isOpen}
          setIsOpen={setIsOpen}
        />

        <main className="flex-1 overflow-auto">
          {/* put padding on inner container instead of outer wrapper */}
          <div className="max-w-7xl mx-auto px-6 py-6">
            {renderMainContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
