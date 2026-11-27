// MyCourses.jsx
import { useEffect, useState } from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import axios from "axios";

export default function MyCourses({ onCourseClick }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get("/api/students/me/courses");
        setCourses(res.data.data || []);
      } catch (err) {
        console.error("Failed to load courses", err);
        setError("Failed to load courses.");
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading courses…</div>;
  }

  if (error) {
    return <div className="text-sm text-destructive">{error}</div>;
  }

  if (!courses.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
        <BookOpen className="mb-3 h-8 w-8 opacity-60" />
        <p className="text-sm">You are not enrolled in any courses yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-blue-600 rounded-lg">
            <BookOpen className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Courses</h1>
            <p className="text-gray-600">Click a course to explore its marks, attendance, and OBE report in a dedicated view.</p>
          </div>
        </div>
      </div>

      {/* Card grid */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((course) => {
          const code = course.code || "Course Code";

          // Main display name → description first, then title
          const name = course.description || course.title || "Unnamed Course";

          // Credit hours: totalCreditHours (theoryCreditHours, labCreditHours)
          const creditHoursDisplay = `${course.totalCreditHours} (${course.theoryCreditHours}, ${course.labCreditHours})`;

          return (
            <button
              key={course._id}
              onClick={() => onCourseClick && onCourseClick(course)}
              className="bg-white rounded-xl shadow-lg p-6 text-left hover:shadow-xl transition-shadow duration-300"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
                      {code}
                    </span>
                    {course.courseType && (
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
                        {course.courseType}
                      </span>
                    )}
                  </div>
                  <div className="text-lg font-semibold leading-snug text-gray-900">
                    {name}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1">
                      {creditHoursDisplay}
                    </span>
                  </div>
                </div>

                <div className="rounded-full bg-gray-100 p-3 text-gray-400 transition-colors hover:bg-indigo-100 hover:text-indigo-600">
                  <ChevronRight className="h-5 w-5" />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1">
                  View details
                </span>
                <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1">
                  Marks • Attendance • OBE
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
