
// frontend/src/pages/Dashboards/Admin/ManageEnrollments.jsx
import { useEffect, useMemo, useState } from "react";
import http from "../../../api/http";
import {
  listEnrollments,
  enrollStudent,
  unenrollStudent,
  bulkEnrollStudents,
} from "../../../api/enrollmentsApi";
import Modal from "../../../components/Modal";
import Pagination from "../../../components/Pagination";
import Toast from "../../../components/Toast";
import { Plus, XCircle, Users, Search, Upload } from "lucide-react";

export default function ManageEnrollments() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [q, setQ] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalEnrollments, setTotalEnrollments] = useState(0);

  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ courseId: "", studentId: "" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Bulk enroll state
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResults, setBulkResults] = useState([]);
  const [bulkSummary, setBulkSummary] = useState(null);

  const columns = [
    { key: "student", label: "Student" },
    { key: "course", label: "Course" },
  ];

  // Search over enrollments table
  // const filtered = useMemo(() => {
  //   const s = q.toLowerCase();
  //   return rows.filter(
  //     (r) =>
  //       r.student.toLowerCase().includes(s) ||
  //       r.course.toLowerCase().includes(s)
  //   );
  // }, [rows, q]);

  // 🔹 Compute which studentIds are already enrolled in the currently selected course
  const enrolledStudentIdsForSelectedCourse = useMemo(() => {
    if (!form.courseId) return new Set();
    const ids = rows
      .filter((r) => r._cid === form.courseId)
      .map((r) => r._sid)
      .filter(Boolean);
    return new Set(ids);
  }, [rows, form.courseId]);

  // 🔹 Available students for the selected course = all students - already enrolled
  const availableStudents = useMemo(() => {
    if (!form.courseId) return [];
    return students.filter(
      (s) => !enrolledStudentIdsForSelectedCourse.has(s._id)
    );
  }, [students, enrolledStudentIdsForSelectedCourse, form.courseId]);

  async function reloadEnrollments(search = q, page = currentPage) {
    const enr = await listEnrollments({ page, limit: 10, search });
    const enrollments = (enr?.data ?? enr ?? []).map((x) => ({
      _id: x._id,
      student: x.studentId
        ? `${x.studentId?.name ?? ""} (${x.studentId?.username ?? ""})`
        : "—",
      course: x.courseId
        ? `${x.courseId?.title ?? ""} (${x.courseId?.code ?? ""})`
        : "—",
      _sid: x.studentId?._id,
      _cid: x.courseId?._id,
    }));
    setRows(enrollments);
    if (enr?.pagination) {
      setTotalPages(enr.pagination.totalPages);
      setTotalEnrollments(enr.pagination.total);
      setCurrentPage(enr.pagination.currentPage);
    }
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await reloadEnrollments(q, currentPage);
      } catch (err) {
        console.error("Failed to load enrollments:", err);
        setToast({
          type: "error",
          message: "Failed to load enrollments.",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [currentPage]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          http.get("/courses", { params: { limit: 1000 } }),
          http.get("/students/list"),
        ]);

        const cData = cRes.data?.data ?? cRes.data ?? [];
        const sData = sRes.data?.data ?? sRes.data ?? [];

        const activeCourses = (Array.isArray(cData) ? cData : []).filter(c => c.isActive);
        setCourses(activeCourses);
        setStudents(Array.isArray(sData) ? sData : []);
      } catch (err) {
        console.error("Failed to load options:", err);
        setToast({
          type: "error",
          message: "Failed to load options.",
        });
      }
    })();
  }, [open]);

  function openEnroll() {
    setForm({ courseId: "", studentId: "" });
    setOpen(true);
  }

  function change(e) {
    const { name, value } = e.target;

    // 🔹 When course changes, clear selected student so we don't keep a stale one
    if (name === "courseId") {
      setForm((f) => ({
        ...f,
        courseId: value,
        studentId: "", // reset student selection when course changes
      }));
      return;
    }

    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.courseId || !form.studentId) {
      setToast({
        type: "error",
        message: "Select both course and student.",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await enrollStudent(form);
      if (res.ok) {
        setToast({
          type: "success",
          message: res.message || "Enrolled.",
        });
        setOpen(false);
        await reloadEnrollments();
      } else {
        setToast({
          type: "error",
          message: res.message || "Enroll failed.",
        });
      }
    } catch (err) {
      console.error("Enroll failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Enroll failed (network).";
      setToast({ type: "error", message: msg });
    } finally {
      setSaving(false);
    }
  }

  const handleUnenroll = (enrollment) => {
    setDeleting(enrollment);
    setIsDeleteModalOpen(true);
  };

  const confirmUnenroll = async () => {
    if (!deleting) return;

    try {
      const res = await unenrollStudent({
        studentId: deleting._sid,
        courseId: deleting._cid,
      });
      if (res.ok) {
        setToast({
          type: "success",
          message: res.message || "Unenrolled successfully!",
        });
        await reloadEnrollments();
      } else {
        setToast({
          type: "error",
          message: res.message || "Unenroll failed.",
        });
      }
    } catch (err) {
      console.error("Unenroll failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Unenroll failed (network).";
      setToast({ type: "error", message: msg });
    } finally {
      setDeleting(null);
      setIsDeleteModalOpen(false);
    }
  };

  async function handleBulkUpload() {
    if (!bulkFile) {
      setToast({
        type: "error",
        message: "Please select a file first.",
      });
      return;
    }

    try {
      setBulkUploading(true);
      setBulkResults([]);
      setBulkSummary(null);

      const formData = new FormData();
      formData.append("file", bulkFile);

      const res = await bulkEnrollStudents(formData);

      setBulkResults(res?.results || []);
      setBulkSummary(res?.summary || null);

      if (res?.ok) {
        setToast({
          type: "success",
          message:
            res.message || "Bulk enrollment completed successfully.",
        });
        await reloadEnrollments();
      } else {
        setToast({
          type: "error",
          message:
            res?.message ||
            "Bulk enrollment completed with errors. See details below.",
        });
      }
    } catch (err) {
      console.error("Bulk enroll failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Bulk enrollment failed. Please try again.";
      setToast({ type: "error", message: msg });
    } finally {
      setBulkUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600 rounded-lg">
                <Users className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Manage Enrollments
                </h1>
                <p className="text-gray-600">
                  Enroll and unenroll students from courses
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setBulkModalOpen(true);
                  setBulkFile(null);
                  setBulkResults([]);
                  setBulkSummary(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-3 bg-white text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-50 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <Upload size={18} />
                Bulk Enroll
              </button>

              <button
                onClick={openEnroll}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <Plus size={20} />
                Enroll Student
              </button>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search enrollments..."
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setCurrentPage(1); // Reset to page 1
                  reloadEnrollments(e.target.value, 1);
                }}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>
            <div className="text-sm text-gray-500">
              {totalEnrollments} enrollment
              {totalEnrollments !== 1 ? "s" : ""} found
            </div>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="bg-white rounded-xl shadow-lg p-12">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">
                Loading enrollments...
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length + 1}
                        className="px-6 py-12 text-center"
                      >
                        <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                          No enrollments found
                        </h3>
                        <p className="text-gray-500">
                          {q
                            ? "Try adjusting your search terms."
                            : "Get started by enrolling students in courses."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr key={row._id} className="hover:bg-gray-50">
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                          >
                            {row[col.key]}
                          </td>
                        ))}
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => handleUnenroll(row)}
                            className="text-red-600 hover:text-red-900 p-2 rounded-lg hover:bg-red-50 transition-colors duration-200"
                            title="Unenroll student"
                          >
                            <XCircle size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {rows.length > 0 && !loading && (
          <div className="flex justify-center mt-6 mb-6">
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        )}

        {/* Enroll modal */}
        {open && (
          <Modal
            isOpen={open}
            onClose={() => setOpen(false)}
            title="Enroll Student"
          >
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Course select */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Course
                  </label>
                  <select
                    name="courseId"
                    value={form.courseId}
                    onChange={change}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    required
                  >
                    <option value="">
                      {courses.length
                        ? "Select course"
                        : "No courses found"}
                    </option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.title} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Student select */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Student
                  </label>
                  <select
                    name="studentId"
                    value={form.studentId}
                    onChange={change}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    required
                    disabled={!form.courseId || availableStudents.length === 0}
                  >
                    <option value="">
                      {!form.courseId
                        ? "Select a course first"
                        : availableStudents.length
                          ? "Select student"
                          : "No eligible students (all already enrolled)"}
                    </option>
                    {availableStudents.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.registrationNumber
                          ? `${s.registrationNumber} – ${s.name}`
                          : `${s.name} (${s.username})`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  disabled={saving}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {saving ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Enrolling...
                    </div>
                  ) : (
                    "Enroll Student"
                  )}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* Confirm unenroll */}
        {isDeleteModalOpen && (
          <Modal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            title="Confirm Unenrollment"
          >
            <div className="space-y-4">
              <p className="text-gray-700">
                Are you sure you want to unenroll "{deleting?.student}" from "
                {deleting?.course}"? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmUnenroll}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                >
                  Unenroll
                </button>
              </div>
            </div>
          </Modal>
        )}

        {/* Bulk modal */}
        {bulkModalOpen && (
          <Modal
            isOpen={bulkModalOpen}
            onClose={() => setBulkModalOpen(false)}
            title="Bulk Enroll Students"
          >
            <div className="space-y-4 text-sm">
              <div className="text-gray-700 space-y-2">
                <p className="font-semibold">How bulk enrollment works</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Prepare a <strong>CSV</strong> or{" "}
                    <strong>Excel (.xlsx / .xls)</strong> file with the header
                    row shown below.
                  </li>
                  <li>
                    <strong>courseCode</strong> must match an existing course
                    code (e.g., CSC101).
                  </li>
                  <li>
                    <strong>registrationNumber</strong> must match a student’s
                    registration number.
                  </li>
                </ol>

                <pre className="bg-gray-100 text-[11px] p-2 rounded mt-2 overflow-x-auto">
                  {`courseCode,registrationNumber
CSC101,SP21-BSE-045
CSC102,FA20-BSE-010`}
                </pre>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Select file
                </label>
                <input
                  type="file"
                  accept=".csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={(e) =>
                    setBulkFile(
                      e.target.files && e.target.files[0]
                        ? e.target.files[0]
                        : null
                    )
                  }
                  className="w-full border rounded px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Supported formats: CSV, .xlsx, .xls
                </p>
              </div>

              {bulkSummary && (
                <div className="text-xs text-gray-700 border rounded p-2">
                  <p>
                    <strong>Summary:</strong>{" "}
                    {bulkSummary.success} success, {bulkSummary.failed} failed,{" "}
                    {bulkSummary.skipped} skipped (total rows:{" "}
                    {bulkSummary.totalRows})
                  </p>
                </div>
              )}

              {bulkResults.length > 0 && (
                <div className="max-h-48 overflow-auto border rounded p-2 text-xs mt-2">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr>
                        <th className="border-b p-1">Row</th>
                        <th className="border-b p-1">Status</th>
                        <th className="border-b p-1">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkResults.map((r, idx) => (
                        <tr key={idx}>
                          <td className="border-b p-1">{r.row}</td>
                          <td className="border-b p-1">
                            {r.status === "success" ? (
                              <span className="text-green-600">
                                Success
                              </span>
                            ) : r.status === "skipped" ? (
                              <span className="text-gray-500">Skipped</span>
                            ) : (
                              <span className="text-red-600">Failed</span>
                            )}
                          </td>
                          <td className="border-b p-1">
                            {r.reason ||
                              `${r.courseCode || ""} ${r.registrationNumber || ""
                              }` ||
                              (r.errors
                                ? JSON.stringify(r.errors)
                                : "")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                  disabled={bulkUploading}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleBulkUpload}
                  disabled={bulkUploading}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {bulkUploading ? "Uploading..." : "Upload"}
                </button>
              </div>
            </div>
          </Modal>
        )}

        {toast && (
          <Toast
            type={toast.type}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
}
