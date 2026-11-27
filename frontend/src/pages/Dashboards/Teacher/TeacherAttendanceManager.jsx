
// frontend/src/pages/Dashboards/Teacher/TeacherAttendanceManager.jsx

import { useEffect, useState } from "react";
import axios from "axios";

import CourseDropdown from "../../../components/CourseDropdown";
import Attendance from "./Attendance"; // existing attendance editor page
import BulkAttendanceUploadModal from "../../../components/BulkAttendanceUploadModal";

export default function TeacherAttendanceManager() {
  // ---------- STATE ----------
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [attendanceDays, setAttendanceDays] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingDays, setLoadingDays] = useState(false);

  // When true, we render Attendance.jsx instead of this manager UI
  const [showAttendancePage, setShowAttendancePage] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null); // ISO string
  const [isNewSession, setIsNewSession] = useState(false); // true = creating new, false = editing existing
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);

  // ---------- HELPERS ----------
  const formatDate = (isoDate) => {
    if (!isoDate) return "";
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-GB", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  };

  const formatTime = (isoDate) => {
    if (!isoDate) return "";
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredDays = attendanceDays.filter((d) => {
    const label = formatDate(d.date);
    return label.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // ---------- EFFECTS ----------

  // Fetch teacher-specific courses (like Marks Manager)
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoadingCourses(true);
        const res = await axios.get("/api/teachers/me/courses", {
          params: { category: "All" },
        });
        setCourses(res.data.data || []);
      } catch (err) {
        console.error("Failed to load teacher courses (attendance)", err);
      } finally {
        setLoadingCourses(false);
      }
    };

    fetchCourses();
  }, []);

  // Fetch attendance days for selected course
  const loadAttendanceDays = async (courseId) => {
    if (!courseId) return;
    try {
      setLoadingDays(true);
      const res = await axios.get("/api/attendance/days", {
        params: { courseId, limit: 60 },
      });
      setAttendanceDays(res.data.data || []);
    } catch (err) {
      console.error("Failed to load attendance days", err);
      setAttendanceDays([]);
    } finally {
      setLoadingDays(false);
    }
  };

  useEffect(() => {
    if (selectedCourse) {
      loadAttendanceDays(selectedCourse);
    } else {
      setAttendanceDays([]);
    }
  }, [selectedCourse]);

  // ---------- HANDLERS ----------

  const openAttendanceForDay = (day) => {
    setSelectedDate(day.date);
    setIsNewSession(false); // Editing existing session
    setShowAttendancePage(true);
  };

  const handleAddNewAttendance = () => {
    // Creating new session - let Attendance.jsx decide / pick date
    setSelectedDate(null);
    setIsNewSession(true); // Creating new session
    setShowAttendancePage(true);
  };

  // Called when attendance is saved successfully from Attendance.jsx
  const handleSaveSuccess = () => {
    setShowAttendancePage(false);
    setIsNewSession(false);
    // Refresh attendance days list
    if (selectedCourse) {
      loadAttendanceDays(selectedCourse);
    }
  };

  // ---------- VIEW SWITCH ----------
  if (showAttendancePage) {
    return (
      <Attendance
        initialCourseId={selectedCourse}
        initialDate={selectedDate}
        onBack={() => setShowAttendancePage(false)}
        onSaveSuccess={handleSaveSuccess}
        isNewSession={isNewSession}
      />
    );
  }

  // ---------- MAIN ATTENDANCE MANAGER UI ----------
  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
          Attendance Manager
        </h1>
        <p className="text-sm text-slate-600">
          Select a course, manage attendance days, and record attendance.
        </p>
      </div>

      {/* Top card: Course + Search + Actions */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm px-4 py-4 md:px-6 md:py-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          {/* Course selection */}
          <div className="w-full md:max-w-md">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-700">
              Select Course
            </h2>
            <CourseDropdown
              courses={courses}
              selectedCourse={selectedCourse}
              onChange={setSelectedCourse}
              disabled={loadingCourses}
            />
          </div>

          {/* Search + Buttons */}
          <div className="w-full md:max-w-xl flex flex-col gap-3">
            {/* Search bar */}
            <div>
              <span className="block mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
                Search Attendance Day
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Type a date, e.g. 2025-11-01"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap justify-start md:justify-end gap-3">
              {/* Add new attendance → open Attendance editor */}
              <button
                className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                disabled={!selectedCourse}
                onClick={handleAddNewAttendance}
              >
                Add New Attendance
              </button>

              {/* Bulk Upload */}
              <button
                className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                disabled={!selectedCourse}
                onClick={() => setShowBulkUploadModal(true)}
              >
                Bulk Upload Attendance
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance days list card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 md:px-6">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Attendance Days
            </h2>
            <p className="text-xs text-slate-500">
              {selectedCourse
                ? "Click a day tile to view or edit attendance."
                : "Select a course above to see its attendance days."}
            </p>
          </div>
          {selectedCourse && (
            <span className="text-xs rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
              {filteredDays.length} day{filteredDays.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        <div className="px-4 py-4 md:px-6 md:py-5">
          {loadingDays && (
            <p className="text-sm text-slate-600">Loading attendance days...</p>
          )}

          {!loadingDays && !selectedCourse && (
            <p className="text-sm text-slate-600">
              Please select a course to view its attendance days.
            </p>
          )}

          {!loadingDays && selectedCourse && filteredDays.length === 0 && (
            <p className="text-sm text-slate-600">
              No attendance days found for this course yet.
            </p>
          )}

          {!loadingDays && filteredDays.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredDays.map((day) => {
                const total = day.totalCount ?? 0;
                const present = day.presentCount ?? 0;
                const absent = day.absentCount ?? 0;

                return (
                  <button
                    key={day.date}
                    onClick={() => openAttendanceForDay(day)}
                    className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left shadow-sm hover:bg-slate-100 hover:border-indigo-300 transition"
                  >
                    {/* Top line: Session label + type */}
                    <div className="flex items-center justify-between w-full">
                      <span className="text-sm font-semibold text-slate-900">
                        {day.sessionLabel || "Session"}
                      </span>
                      <span className="text-xs rounded-full bg-slate-200 px-2 py-0.5 font-medium text-slate-800">
                        {day.classType || "Theory"}
                      </span>
                    </div>

                    {/* Date */}
                    <span className="mt-1 text-xs text-slate-600">
                      {formatDate(day.date)}{" "}
                      {day.updatedAt
                        ? `· Updated ${formatTime(day.updatedAt)}`
                        : ""}
                    </span>

                    {/* Counts */}
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center rounded-full bg-slate-200 px-2 py-0.5 text-slate-800">
                        Total: <span className="ml-1 font-semibold">{total}</span>
                      </span>
                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                        Present:{" "}
                        <span className="ml-1 font-semibold">{present}</span>
                      </span>
                      <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-rose-800">
                        Absent:{" "}
                        <span className="ml-1 font-semibold">{absent}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bulk Upload Modal */}
      {showBulkUploadModal && selectedCourse && (
        <BulkAttendanceUploadModal
          courseId={selectedCourse}
          courseName={
            courses.find((c) => c._id === selectedCourse)?.courseName || ""
          }
          onClose={() => setShowBulkUploadModal(false)}
          onSuccess={() => {
            setShowBulkUploadModal(false);
            if (selectedCourse) loadAttendanceDays(selectedCourse);
          }}
        />
      )}
    </div>
  );
}
