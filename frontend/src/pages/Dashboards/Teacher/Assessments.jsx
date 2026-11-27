// frontend/src/pages/Dashboards/Teacher/Assessments.jsx
import { useEffect, useMemo, useState } from "react";
import http from "../../../api/http";
import Modal from "../../../components/Modal";
import Toast from "../../../components/Toast";
import { Plus, Pencil, Trash2 } from "lucide-react";


const PRESETS = {
  standard: {
    label: "Standard (Q15 / A10 / M25 / F25)",
    items: [
      { name: "Quiz", weight: 15, maxScore: 100, active: true },
      { name: "Assignment", weight: 10, maxScore: 100, active: true },
      { name: "Midterm", weight: 25, maxScore: 100, active: true },
      { name: "Final", weight: 25, maxScore: 100, active: true },
    ],
  },
  lab: {
    label: "Lab (Lab Final 60 / Assignments 20 / Graded Lab 20)",
    items: [
      { name: "Lab Final", weight: 60, maxScore: 100, active: true },
      { name: "Assignments", weight: 20, maxScore: 100, active: true },
      { name: "Graded Lab Activity", weight: 20, maxScore: 100, active: true },
    ],
  },
};

function percentBar(pct = 0) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="h-2 w-full bg-gray-200 rounded">
      <div
        className={`h-2 rounded ${clamped === 100 ? "bg-emerald-500" : "bg-amber-500"}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}


export default function Assessments() {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [presetKey, setPresetKey] = useState("standard");

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", weight: 0, maxScore: 100, active: true });

  const totalWeight = useMemo(
    () => rows.reduce((s, r) => s + Number(r.weight || 0), 0),
    [rows]
  );

  /** ---- Load courses and first course’s components ---- */
  useEffect(() => {
    (async () => {
      try {
        // Courses list (kept simple; you can filter by instructor on the API if needed)
        const c = await http.get("/courses");
        if (c.data?.ok) {
          const list = c.data.data || [];
          setCourses(list);
          if (list.length) setCourseId(list[0]._id);
        } else {
          throw new Error(c.data?.message || "Failed to load courses");
        }
      } catch (e) {
        console.error(e);
        setToast({ type: "error", message: e.message || "Failed to load courses" });
      }
    })();
  }, []);

  useEffect(() => {
    if (!courseId) return;
    (async () => {
      setLoading(true);
      try {
        const r = await http.get(`/assessment-components?courseId=${courseId}`);
        if (r.data?.ok) {
          setRows(r.data.data || []);
        } else {
          throw new Error(r.data?.message || "Failed to load components");
        }
      } catch (e) {
        console.error(e);
        setRows([]);
        setToast({ type: "error", message: e.message || "Failed to load components" });
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId]);

  /** ---- UI handlers ---- */
  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", weight: 0, maxScore: 100, active: true });
    setOpenModal(true);
  };
  const openEdit = (row) => {
    setEditing(row);
    setForm({
      name: row.name || "",
      weight: row.weight || 0,
      maxScore: row.maxScore || 100,
      active: !!row.isActive,
    });
    setOpenModal(true);
  };
  const change = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  async function save(e) {
    e.preventDefault();
    try {
      if (!courseId) throw new Error("Select a course first.");

      if (editing) {
        const r = await http.put(`/assessment-components/${editing._id}`, {
          ...form,
          courseId,
        });
        if (!r.data?.ok) throw new Error(r.data?.message || "Update failed");
        setToast({ type: "success", message: "Component updated" });
      } else {
        const r = await http.post(`/assessment-components`, {
          ...form,
          courseId,
        });
        if (!r.data?.ok) throw new Error(r.data?.message || "Create failed");
        setToast({ type: "success", message: "Component added" });
      }

      
      const fresh = await http.get(`/assessment-components?courseId=${courseId}`);
      setRows(fresh.data?.data || []);
      setOpenModal(false);
    } catch (err) {
      setToast({ type: "error", message: err.message || "Save failed" });
    }
  }

  async function remove(row) {
    if (!confirm(`Delete "${row.name}"?`)) return;
    try {
      const r = await http.delete(`/assessment-components/${row._id}`);
      if (!r.data?.ok) throw new Error(r.data?.message || "Delete failed");

      const fresh = await http.get(`/assessment-components?courseId=${courseId}`);
      setRows(fresh.data?.data || []);
      setToast({ type: "success", message: "Component deleted" });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Delete failed" });
    }
  }

  async function applyPreset() {
    try {
      if (!courseId) throw new Error("Select a course first.");
      const r = await http.post(`/assessment-components/bootstrap`, {
        courseId,
        preset: presetKey,
      });
      if (!r.data?.ok) throw new Error(r.data?.message || "Failed to apply preset");

      const fresh = await http.get(`/assessment-components?courseId=${courseId}`);
      setRows(fresh.data?.data || []);
      setToast({ type: "success", message: "Preset applied" });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Failed to apply preset" });
    }
  }

  return (
    <div className="space-y-4 p-4">
      {/* HEADER / TOOLBAR */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Assessment Components</h1>
          <p className="text-sm text-gray-600">Set up how this course is graded. Total must be 100%.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="border rounded px-3 py-2 min-w-[260px]"
          >
            {courses.length === 0 && <option value="">No courses</option>}
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title} ({c.code})
              </option>
            ))}
          </select>

          <select
            value={presetKey}
            onChange={(e) => setPresetKey(e.target.value)}
            className="border rounded px-3 py-2"
          >
            {Object.entries(PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            onClick={applyPreset}
            className="px-3 py-2 rounded bg-black text-white"
          >
            Apply Preset
          </button>
        </div>
      </div>

      {/* SUMMARY CARD */}
      <div className="rounded-xl border p-4 bg-white">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Total weight</span>
          <span className={`${totalWeight === 100 ? "text-emerald-600" : "text-amber-600"} font-semibold`}>
            {totalWeight}% {totalWeight === 100 ? "(ok)" : "(add up to 100%)"}
          </span>
        </div>
        <div className="mt-2">{percentBar(totalWeight)}</div>
      </div>

      {/* TABLE CARD */}
      <div className="rounded-xl border bg-white overflow-hidden">
        <div className="flex items-center justify-between p-3">
          <div className="text-sm text-gray-600">
            {rows.length ? `Total is ${totalWeight}%` : "No components yet."}
          </div>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-3 py-2 bg-black text-white rounded"
          >
            <Plus size={16} /> Add Component
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-t">
            <thead className="bg-gray-50 text-left text-sm">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Weight %</th>
                <th className="px-4 py-2 font-medium">Max Score</th>
                <th className="px-4 py-2 font-medium">Active</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading && (
                <tr>
                  <td className="px-4 py-3 text-gray-500" colSpan={5}>
                    Loading…
                  </td>
                </tr>
              )}

              {!loading && rows.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-gray-500" colSpan={5}>
                    No components yet. Use <b>Add Component</b> or <b>Apply Preset</b>.
                  </td>
                </tr>
              )}

              {!loading &&
                rows.map((r) => (
                  <tr key={r._id} className="odd:bg-white even:bg-gray-50">
                    <td className="px-4 py-2">{r.name}</td>
                    <td className="px-4 py-2">{r.weight}%</td>
                    <td className="px-4 py-2">{r.maxScore}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          r.isActive ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {r.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 border rounded"
                          title="Edit"
                        >
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          onClick={() => remove(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 border rounded text-red-600"
                          title="Delete"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {openModal && (
        <Modal isOpen={openModal} onClose={() => setOpenModal(false)} title={editing ? "Edit Component" : "Add Component"}>
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="block text-sm mb-1">Name</label>
              <input
                name="name"
                value={form.name}
                onChange={change}
                className="border rounded p-2 w-full"
                placeholder="e.g., Quiz"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm mb-1">Weight %</label>
                <input
                  type="number"
                  name="weight"
                  min={0}
                  max={100}
                  value={form.weight}
                  onChange={change}
                  className="border rounded p-2 w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Max Score</label>
                <input
                  type="number"
                  name="maxScore"
                  min={1}
                  value={form.maxScore}
                  onChange={change}
                  className="border rounded p-2 w-full"
                  required
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="active"
                checked={form.active}
                onChange={change}
              />
              Active
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="border px-3 py-2 rounded"
              >
                Cancel
              </button>
              <button className="bg-black text-white px-3 py-2 rounded">
                {editing ? "Update" : "Save"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* TOAST */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
