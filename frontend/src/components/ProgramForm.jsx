import { useState, useEffect } from "react";

export default function ProgramForm({ initialData = {}, onSubmit, loading, onCancel, isUpdate = false }) {
  const [form, setForm] = useState({
    programId: initialData.programId || "",
    programName: initialData.programName || "",
    department: initialData.department || "",
    level: initialData.level || "Undergraduate",
    status: initialData.status || "Active",
    startingYear: initialData.startingYear || new Date().getFullYear(),
    semester: initialData.semester || "Fall",
  });

  const [errors, setErrors] = useState({});

  const validateProgramId = (value) => {
    if (!/^[A-Z]{3}$/.test(value)) {
      return "Program ID must be exactly 3 uppercase letters (e.g., ABC).";
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    if (name === 'programId') {
      const upperValue = value.toUpperCase();
      setForm((prev) => ({ ...prev, programId: upperValue }));
      const error = validateProgramId(upperValue);
      setErrors((prev) => ({ ...prev, programId: error }));
    } else {
      setForm((prev) => ({ ...prev, [name]: type === "number" ? Number(value) : value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (errors.programId) {
      return;
    }
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Program ID</label>
          <input
            name="programId"
            value={form.programId}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />
          {errors.programId && <p className="text-red-500 text-sm mt-1">{errors.programId}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Program Name</label>
          <input
            name="programName"
            value={form.programName}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Department</label>
          <select
            name="department"
            value={form.department}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          >
            <option value="">Select Department</option>
            <option value="Department of Art and Design">Department of Art and Design</option>
            <option value="Department of Architecture">Department of Architecture</option>
            <option value="Department of Biosciences">Department of Biosciences</option>
            <option value="Department of Computer Sciences">Department of Computer Sciences</option>
            <option value="Department of Electrical and Computer Engineering">Department of Electrical and Computer Engineering</option>
            <option value="Department of Humanities">Department of Humanities</option>
            <option value="Department of Mathematics">Department of Mathematics</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Level</label>
          <select
            name="level"
            value={form.level}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="Undergraduate">Undergraduate</option>
            <option value="Master">Master</option>
            <option value="PhD">PhD</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Starting Year</label>
          <input
            name="startingYear"
            type="number"
            value={form.startingYear}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            min="1900"
            max={new Date().getFullYear() + 10}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Semester</label>
          <select
            name="semester"
            value={form.semester}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="Fall">Fall</option>
            <option value="Spring">Spring</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border rounded hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Saving..." : (isUpdate ? "Update Program" : "Create Program")}
        </button>
      </div>
    </form>
  );
}
