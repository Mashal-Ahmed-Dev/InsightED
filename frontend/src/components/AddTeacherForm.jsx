import { useState, useEffect } from "react";
import { createTeacher, updateTeacher } from "../api/teachersApi";
import { fetchProgramDropdown } from "../api/programsApi";

export default function AddTeacherForm({ onClose, onSuccess, isEdit = false, initialData = {} }) {
  const [formData, setFormData] = useState({
    cnic: "",
    name: "",
    department: "",
    designation: "",
    program: "",
    username: "",
    password: "",
    confirmPassword: "",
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
    if (isEdit && initialData) {
      setFormData({
        cnic: initialData.userId || "",
        name: initialData.name || "",
        department: initialData.department || "",
        designation: initialData.designation || "",
        program: initialData.program || "",
        username: initialData.username || "",
        password: "",
        confirmPassword: "",
        status: initialData.status === "active" ? "Active" : "Inactive",
      });
    }
  }, [isEdit, initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Auto-populate department if program changes
    if (name === "program") {
      const selectedProgram = programs.find((p) => p.value === value);
      if (selectedProgram) {
        setFormData((prev) => ({ ...prev, department: selectedProgram.department }));
      }
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // CNIC validation
    if (!/^\d{5}-\d{7}-\d{1}$/.test(formData.cnic)) {
      newErrors.cnic = "CNIC must be in format 00000-0000000-0";
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.username)) {
      newErrors.username = "Invalid email format";
    }

    // Password validation (only for create or if password provided)
    if ((!isEdit || formData.password) && !isEdit) {
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!passwordRegex.test(formData.password)) {
        newErrors.password = "Password must be at least 8 characters with uppercase, lowercase, number, and special character";
      }

      // Confirm password
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    // Required fields
    const requiredFields = ["cnic", "name", "department", "designation", "program", "username"];
    if (!isEdit && (!isEdit || formData.password)) {
      requiredFields.push("password");
    }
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
    console.log("Form submitted", formData);
    if (!validateForm()) {
      console.log("Validation failed", errors);
      return;
    }
    console.log("Validation passed, sending API call");
    setLoading(true);
    try {
      const dataToSend = { ...formData };
      if (isEdit && !dataToSend.password) {
        delete dataToSend.password;
        delete dataToSend.confirmPassword;
      }
      dataToSend.isActive = dataToSend.status === "Active";
      delete dataToSend.status;

      console.log("Data to send:", dataToSend);
      if (isEdit) {
        await updateTeacher(formData.cnic, dataToSend);
      } else {
        await createTeacher(dataToSend);
      }
      console.log("API call successful");
      onSuccess();
      onClose();
    } catch (error) {
      console.log("API call failed", error);
      console.log("Error response data:", error.response?.data);
      if (error.response?.data?.errors) {
        if (Array.isArray(error.response.data.errors)) {
          setErrors({ general: error.response.data.errors.map(e => e.msg || e).join(', ') });
        } else if (typeof error.response.data.errors === 'object') {
          // If errors is an object with keys and messages
          const messages = Object.values(error.response.data.errors).map(e => e.msg || e).join(', ');
          setErrors({ general: messages });
        } else {
          setErrors({ general: error.response.data.errors.toString() });
        }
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
            disabled={isEdit} // CNIC shouldn't change on edit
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
            placeholder="teacher@example.com"
            className="w-full border p-2 rounded"
          />
          {errors.username && <p className="text-red-600 text-sm">{errors.username}</p>}
        </div>



        {!isEdit && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full border p-2 rounded"
              />
              {errors.password && <p className="text-red-600 text-sm">{errors.password}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full border p-2 rounded"
              />
              {errors.confirmPassword && <p className="text-red-600 text-sm">{errors.confirmPassword}</p>}
            </div>
          </>
        )}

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
          <label className="block text-sm font-medium mb-1">Department</label>
          <input
            type="text"
            name="department"
            value={formData.department}
            onChange={handleChange}
            readOnly
            className="w-full border p-2 rounded bg-gray-100 text-gray-500 cursor-not-allowed"
          />
          {errors.department && <p className="text-red-600 text-sm">{errors.department}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Designation</label>
          <input
            type="text"
            name="designation"
            value={formData.designation}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          {errors.designation && <p className="text-red-600 text-sm">{errors.designation}</p>}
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
          {loading ? (isEdit ? "Updating..." : "Creating...") : (isEdit ? "Update Teacher" : "Create Teacher")}
        </button>
      </div>
    </form >
  );
}
