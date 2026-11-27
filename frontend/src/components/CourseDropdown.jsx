// frontend/src/components/CourseDropdown.jsx
export default function CourseDropdown({ courses, selectedCourse, onChange }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium mb-2">
        Select Course
      </label>

      <select
        className="w-full p-2 border rounded"
        value={selectedCourse || ""}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">-- Select Course --</option>

        {courses.map((course) => (
          <option key={course._id} value={course._id}>
            {course.code} — {course.title}
          </option>
        ))}
      </select>
    </div>
  );
}
