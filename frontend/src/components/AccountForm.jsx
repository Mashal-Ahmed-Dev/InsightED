import { useState, useEffect } from "react";

export default function AccountForm({ initialData = {}, onSubmit, loading, onCancel, isUpdate = false }) {
  const [form, setForm] = useState({
    cnic: initialData.userId || "",
    name: initialData.name || "",
    username: initialData.username || "",
    password: "",
    role: initialData.role || "admin",
    isActive: initialData.isActive ?? true,
  });

  const passwordValid = isUpdate ? true : /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.password);

  useEffect(() => {
    // No need to fetch next userId since we replaced userId with CNIC input
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "cnic") {
      // Auto-format CNIC: remove non-digits, add dashes
      const digits = value.replace(/\D/g, "");
      let formatted = digits;
      if (digits.length > 5) formatted = digits.slice(0, 5) + "-" + digits.slice(5);
      if (digits.length > 12) formatted = formatted.slice(0, 13) + "-" + digits.slice(12, 13);
      setForm((prev) => ({ ...prev, [name]: formatted }));
    } else {
      setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!passwordValid) return;
    // Map cnic to userId for backend submission
    const submitForm = { ...form, userId: form.cnic };
    delete submitForm.cnic;
    if (isUpdate) delete submitForm.password;
    onSubmit(submitForm);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block font-medium">CNIC</label>
        <input
          name="cnic"
          value={form.cnic}
          onChange={handleChange}
          className="border p-2 w-full rounded"
          placeholder="00000-0000000-0"
          required
        />
      </div>

      <div>
        <label className="block font-medium">Name</label>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          className="border p-2 w-full rounded"
          required
        />
      </div>

      <div>
        <label className="block font-medium">Email (username)</label>
        <input
          name="username"
          type="email"
          value={form.username}
          onChange={handleChange}
          className="border p-2 w-full rounded"
          required
        />
      </div>

      {!isUpdate && (
        <div>
          <label className="block font-medium">Password</label>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            className="border p-2 w-full rounded"
            required
          />
          {form.password && !passwordValid && (
            <p className="text-sm text-red-600">
              Must be 8+ chars with uppercase, lowercase, and number
            </p>
          )}
        </div>
      )}

      <div>
        <label className="block font-medium">Role</label>
        <select
          name="role"
          value={form.role}
          onChange={handleChange}
          className="border p-2 w-full rounded"
        >
          <option value="admin">Admin</option>
          <option value="master">Master Admin</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={handleChange}
        />
        <label>Status Active</label>
      </div>

      <div className="flex justify-end gap-2 mt-6">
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
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Saving..." : (isUpdate ? "Update Account" : "Create Account")}
        </button>
      </div>
    </form>
  );
}
