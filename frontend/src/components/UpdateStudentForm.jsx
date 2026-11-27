import { useState, useEffect } from "react";
import { updateStudent } from "../api/studentsApi";
import { fetchProgramDropdown } from "../api/programsApi";

export default function UpdateStudentForm({ student, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    registrationNumber: "",
    name: "",
    program: "",
    department: "",
    batch: "",
    username: "",
    username: "",
    cnic: "",
    status: "Active",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [programs, setPrograms] = useState([]);

  useEffect(() => {
    const loadPrograms = async () => {
      try {
        const data = await fetchProgramDropdown();
        setPrograms(data);
      } catch (err) {
        console.error("Failed to load programs", err);
      }
    };
    loadPrograms();
  }, []);

  useEffect(() => {
    if (student) {
      setFormData({
        registrationNumber: student.registrationNumber || "",
        name: student.name || "",
        program: student.program || "",
        department: student.department || "",
        batch: student.batch || "",
        username: student.username || "",
        username: student.username || "",
        cnic: student.userId || "", // userId field holds the CNIC string from getStudents aggregation
        status: student.status === "active" ? "Active" : "Inactive",
      });
    }
  }, [student]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Auto-populate department if program changes
    if (name === "program") {
      const selectedProgram = programs.find((p) => p.value === value);
      if (selectedProgram) {
        setFormData((prev) => ({ ...prev, department: selectedProgram.department }));
      }
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!/^\d{5}-\d{7}-\d{1}$/.test(formData.cnic)) {
      newErrors.cnic = "CNIC must be in format 00000-0000000-0";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.username)) {
      newErrors.username = "Invalid email format";
    }



    if (!/^[A-Z]{2}\d{2}-[A-Z]{3}-\d{3}$/.test(formData.registrationNumber)) {
      newErrors.registrationNumber = "Registration number must be in format AA00-AAA-000";
    }

    if (!/^(Spring|Fall)-\d{4}$/.test(formData.batch)) {
      newErrors.batch = "Batch must be in format Spring-YYYY or Fall-YYYY";
    }

    const requiredFields = ["registrationNumber", "name", "program", "department", "batch", "username", "cnic"];
    requiredFields.forEach(field => {
      if (!formData[field].trim()) {
        newErrors[field] = `${field} is required`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const updateData = {
        ...formData,
        isActive: formData.status === "Active",
      };
      delete updateData.status;

      await updateStudent(student._id, updateData); // Use _id (Student ID), not userId (which is CNIC)
      onSuccess();
      onClose();
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        setErrors({ general: error.response?.data?.message || "An error occurred" });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errors.general && (
        <div className="text-red-600 text-sm">{errors.general}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">CNIC</label>
          <input
            type="text"
            name="cnic"
            value={formData.cnic}
            onChange={handleChange}
            placeholder="00000-0000000-0"
            className="w-full border p-2 rounded"
          />
          {errors.cnic && <p className="text-red-600 text-sm">{errors.cnic}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Email (Username)</label>
          <input
            type="email"
            name="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="student@example.com"
            className="w-full border p-2 rounded"
          />
          {errors.username && <p className="text-red-600 text-sm">{errors.username}</p>}
        </div>



        <div>
          <label className="block text-sm font-medium mb-1">Registration Number</label>
          <input
            type="text"
            name="registrationNumber"
            value={formData.registrationNumber}
            onChange={handleChange}
            placeholder="AA00-AAA-000"
            className="w-full border p-2 rounded"
          />
          {errors.registrationNumber && <p className="text-red-600 text-sm">{errors.registrationNumber}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          {errors.name && <p className="text-red-600 text-sm">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Program</label>
          <select
            name="program"
            value={formData.program}
            onChange={handleChange}
            className="w-full border p-2 rounded bg-white"
          >
            <option value="">Select Program</option>
            {programs.map((p) => (
              <option key={p.id} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          {errors.program && <p className="text-red-600 text-sm">{errors.program}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Department</label>
          <input
            type="text"
            name="department"
            value={formData.department}
            readOnly
            className="w-full border p-2 rounded bg-gray-100 text-gray-500 cursor-not-allowed"
          />
          {errors.department && <p className="text-red-600 text-sm">{errors.department}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Batch</label>
          <input
            type="text"
            name="batch"
            value={formData.batch}
            onChange={handleChange}
            placeholder="Spring-2023"
            className="w-full border p-2 rounded"
          />
          {errors.batch && <p className="text-red-600 text-sm">{errors.batch}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="w-full border p-2 rounded bg-white"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 border rounded hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Student"}
        </button>
      </div>
    </form>
  );
}
