
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  bulkUploadCourses,
} from "../../../api/coursesApi";
import DashboardTable from "../../../components/DashboardTable";
import SearchBar from "../../../components/SearchBar";
import Pagination from "../../../components/Pagination";
import Modal from "../../../components/Modal";
import Toast from "../../../components/Toast";
import {
  Edit,
  Trash2,
  Plus,
  BookOpen,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  Upload,
} from "lucide-react";

const blank = {
  title: "",
  code: "",
  description: "",
  theoryCreditHours: 3,
  courseType: "Theory",
  labCreditHours: 0,
  isActive: true,
};

export default function ManageCourses() {
  const [rows, setRows] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState(null);
  const [q, setQ] = useState("");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [deleting, setDeleting] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Bulk upload related state
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResults, setBulkResults] = useState([]);
  const [bulkSummary, setBulkSummary] = useState(null);

  // Calculate totalCreditHours based on courseType, theoryCreditHours, labCreditHours
  const calculatedTotal = useMemo(() => {
    const theory = Number(form.theoryCreditHours) || 0;
    const lab =
      form.courseType === "Lab" ? Number(form.labCreditHours) || 0 : 0;
    return theory + lab;
  }, [form.theoryCreditHours, form.labCreditHours, form.courseType]);
  const [saving, setSaving] = useState(false);

  const handleClose = useCallback(() => setOpen(false), []);

  const columns = [
    { key: "title", label: "Title" },
    { key: "code", label: "Code" },
    { key: "totalCreditHours", label: "Total Credit Hours" },
    { key: "theoryCreditHours", label: "Theory Credit Hours" },
    { key: "courseType", label: "Course Type" },
    { key: "labCreditHours", label: "Lab Credit Hours" },
    { key: "isActive", label: "Active" },
  ];

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return rows.filter(
      (r) =>
        r.title?.toLowerCase().includes(s) ||
        r.code?.toLowerCase().includes(s)
    );
  }, [rows, q]);

  const handleDelete = (course) => {
    setDeleting(course);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      const res = await deleteCourse(deleting._id);
      if (res.ok) {
        setToast({
          type: "success",
          message: "Course deleted successfully!",
        });
        await load();
      } else {
        setToast({
          type: "error",
          message: res.message || "Failed to delete course.",
        });
      }
    } catch (err) {
      console.error(err);
      setToast({
        type: "error",
        message: "Network error while deleting.",
      });
    } finally {
      setDeleting(null);
      setIsDeleteModalOpen(false);
    }
  };

  const actions = [
    {
      title: "Edit",
      icon: Edit,
      onClick: (r) => {
        setEditing(r);
        setForm({ ...blank, ...r });
        setOpen(true);
      },
    },
    { title: "Delete", icon: Trash2, onClick: handleDelete },
  ];

  async function load(searchStr = q, page = currentPage) {
    setLoading(true);
    setErr("");
    try {
      const params = {
        page: page,
        limit: 12, // Grid layout fits 3 columns nicely
      };
      if (searchStr) params.search = searchStr;

      const res = await getCourses(params);
      if (res.ok) {
        setRows(res.data || []);
        if (res.pagination) {
          setTotalPages(res.pagination.totalPages);
          setTotalCourses(res.pagination.totalCourses);
          setCurrentPage(res.pagination.currentPage);
        }
      } else {
        setErr(res.message || "Failed to load.");
      }
    } catch {
      setErr("Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(q, currentPage);
  }, [currentPage]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function openAdd() {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  }

  function change(e) {
    const { name, type, checked, value } = e.target;
    let processedValue = type === "checkbox" ? checked : value;
    if (name === "code") {
      processedValue = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    }
    setForm((f) => ({ ...f, [name]: processedValue }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    const trimmedCode = form.code.trim();
    // Client-side validation for code format
    if (!/^[A-Z]{3}\d{3}$/i.test(trimmedCode)) {
      setToast({
        type: "error",
        message:
          "Course code must be in format AAA000 (3 uppercase letters followed by 3 digits, e.g., CSC101)",
      });
      setSaving(false);
      return;
    }
    // Validate title and other basics
    if (!form.title.trim()) {
      setToast({
        type: "error",
        message: "Course title is required",
      });
      setSaving(false);
      return;
    }
    if (!form.description.trim()) {
      setToast({
        type: "error",
        message: "Course description is required",
      });
      setSaving(false);
      return;
    }
    if (Number(form.theoryCreditHours) <= 0) {
      setToast({
        type: "error",
        message: "Theory credit hours must be greater than 0",
      });
      setSaving(false);
      return;
    }
    if (form.courseType === "Lab" && Number(form.labCreditHours) < 0) {
      setToast({
        type: "error",
        message: "Lab credit hours must be 0 or greater",
      });
      setSaving(false);
      return;
    }
    const payload = {
      title: form.title.trim(),
      code: trimmedCode,
      description: form.description.trim(),
      totalCreditHours: calculatedTotal,
      theoryCreditHours: Number(form.theoryCreditHours),
      courseType: form.courseType,
      ...(form.courseType === "Lab" && {
        labCreditHours: Number(form.labCreditHours),
      }),
      isActive: !!form.isActive,
    };
    try {
      const res = editing
        ? await updateCourse(editing._id, payload)
        : await createCourse(payload);
      if (res.ok) {
        setToast({
          type: "success",
          message: res.message || "Course saved successfully.",
        });
        setOpen(false);
        load(q);
      } else {
        // Map common API errors to more user-friendly messages
        let errorMsg = res.message || "Save failed.";
        if (res.message?.includes("unique"))
          errorMsg =
            "Course code already exists. Please use a different code.";
        else if (res.message?.includes("format"))
          errorMsg =
            "Invalid course code format. Use AAA000 (e.g., CSC101).";
        else if (res.message?.includes("credit hours"))
          errorMsg =
            "Total credit hours do not match theory + lab hours. Please check your inputs.";
        else if (
          res.message?.includes("Theory") &&
          res.message?.includes("labCreditHours")
        )
          errorMsg =
            "For Theory courses, lab credit hours must be 0.";
        else if (
          res.message?.includes("Lab") &&
          res.message?.includes("labCreditHours")
        )
          errorMsg =
            "Lab credit hours are required for Lab courses.";
        setToast({ type: "error", message: errorMsg });
      }
    } catch (error) {
      setToast({
        type: "error",
        message:
          "Network error. Please check your connection and try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  // Bulk upload handler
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

      const res = await bulkUploadCourses(formData);

      setBulkResults(res?.results || []);
      setBulkSummary(res?.summary || null);

      if (res?.ok) {
        setToast({
          type: "success",
          message:
            res.message || "Bulk upload completed successfully.",
        });
        // reload courses so new ones appear
        await load(q);
      } else {
        setToast({
          type: "error",
          message:
            res?.message ||
            "Bulk upload completed with errors. See details below.",
        });
      }
    } catch (error) {
      console.error("Bulk upload failed:", error);
      setToast({
        type: "error",
        message:
          "Unexpected error during bulk upload. Please try again.",
      });
    } finally {
      setBulkUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600 rounded-lg">
                <BookOpen className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Manage Courses
                </h1>
                <p className="text-gray-600">
                  Create and manage your course catalog
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {/* Bulk Upload button */}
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
                Bulk Upload
              </button>

              <button
                onClick={openAdd}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <Plus size={20} />
                Add Course
              </button>
            </div>
          </div>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search courses..."
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setCurrentPage(1); // Reset to page 1 on search
                  load(e.target.value, 1);
                }}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>
            <div className="text-sm text-gray-500">
              {totalCourses} course
              {totalCourses !== 1 ? "s" : ""} found
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        {loading ? (
          <div className="bg-white rounded-xl shadow-lg p-12">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">
                Loading courses...
              </span>
            </div>
          </div>
        ) : err ? (
          <div className="bg-white rounded-xl shadow-lg p-12">
            <div className="text-center text-red-600">
              <XCircle className="h-12 w-12 mx-auto mb-4" />
              <p className="text-lg font-medium">
                Error loading courses
              </p>
              <p className="text-sm text-gray-500">{err}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {rows.map((course) => ( // Removed 'filtered' usage as backend searches
                <div
                  key={course._id}
                  className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-1">
                          {course.title}
                        </h3>
                        <p className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-md inline-block">
                          {course.code}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {course.isActive ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500" />
                        )}
                      </div>
                    </div>

                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                      {course.description}
                    </p>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Type:</span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${course.courseType === "Theory"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-orange-100 text-orange-800"
                            }`}
                        >
                          {course.courseType}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                          Total Credits:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {course.totalCreditHours}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                          Theory:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {course.theoryCreditHours}
                        </span>
                      </div>
                      {course.courseType === "Lab" && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">
                            Lab:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {course.labCreditHours}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span className="text-xs text-gray-500">
                          {course.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditing(course);
                            setForm({ ...blank, ...course });
                            setOpen(true);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200"
                          title="Edit course"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(course)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                          title="Delete course"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {rows.length > 0 && (
              <div className="flex justify-center mt-6">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </>
        )}

        {rows.length === 0 && !loading && !err && (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">
              No courses found
            </h3>
            <p className="text-gray-500 mb-6">
              {q
                ? "Try adjusting your search terms."
                : "Get started by adding your first course."}
            </p>
            {!q && (
              <button
                onClick={openAdd}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200"
              >
                <Plus size={20} />
                Add Course
              </button>
            )}
          </div>
        )}

        {open && (
          <Modal
            isOpen={open}
            onClose={handleClose}
            title={editing ? "Edit Course" : "Add Course"}
          >
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Course Title
                  </label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={change}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter course title"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Course Code
                  </label>
                  <input
                    name="code"
                    value={form.code}
                    onChange={change}
                    required
                    pattern="^[A-Z]{3}\d{3}$"
                    title="Course code must be 3 uppercase letters followed by 3 digits, e.g., CSC101"
                    maxLength="6"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 uppercase"
                    placeholder="AAA000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Total Credit Hours
                  </label>
                  <input
                    name="totalCreditHours"
                    type="number"
                    value={calculatedTotal}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Course Type
                  </label>
                  <select
                    name="courseType"
                    value={form.courseType}
                    onChange={change}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  >
                    <option value="Theory">Theory</option>
                    <option value="Lab">Lab</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Theory Credit Hours
                </label>
                <input
                  name="theoryCreditHours"
                  type="number"
                  value={form.theoryCreditHours}
                  onChange={change}
                  required
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>

              {form.courseType === "Lab" && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Lab Credit Hours
                  </label>
                  <input
                    name="labCreditHours"
                    type="number"
                    value={form.labCreditHours}
                    onChange={change}
                    required
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Course Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={change}
                  rows={3}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                  placeholder="Enter course description"
                />
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={change}
                  className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                />
                <label className="text-sm font-medium text-gray-700">
                  Course is active
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleClose}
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
                      Saving...
                    </div>
                  ) : (
                    "Save Course"
                  )}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {isDeleteModalOpen && (
          <Modal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            title="Confirm Delete"
          >
            <div className="space-y-4">
              <p className="text-gray-700">
                Are you sure you want to delete the course "
                {deleting?.title}" ({deleting?.code})? This action
                cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                >
                  Delete
                </button>
              </div>
            </div>
          </Modal>
        )}

        {/* 🔹 Bulk Upload Modal with template downloads */}
        {bulkModalOpen && (
          <Modal
            isOpen={bulkModalOpen}
            onClose={() => setBulkModalOpen(false)}
            title="Bulk Upload Courses"
          >
            <div className="space-y-4 text-sm">
              <div className="text-gray-700 space-y-2">
                <p className="font-semibold">How bulk upload works</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Download a <strong>CSV or Excel template</strong> using
                    the buttons below.
                  </li>
                  <li>
                    Fill in your courses in the template, following the
                    required columns and rules.
                  </li>
                  <li>
                    Upload the completed file and click{" "}
                    <strong>Upload</strong>.
                  </li>
                </ol>

                {/* 🔹 Template download buttons */}
                <div className="mt-3">
                  <p className="font-medium mb-1">Download templates</p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="/templates/course_bulk_template.csv"
                      download
                      className="inline-flex items-center px-3 py-1.5 text-xs rounded border border-gray-300 hover:bg-gray-50 transition"
                    >
                      Download CSV Template
                    </a>
                    <a
                      href="/templates/course_bulk_template.xlsx"
                      download
                      className="inline-flex items-center px-3 py-1.5 text-xs rounded border border-gray-300 hover:bg-gray-50 transition"
                    >
                      Download Excel Template
                    </a>
                  </div>
                </div>

                <pre className="bg-gray-100 text-[11px] p-2 rounded mt-2 overflow-x-auto">
                  {`Title, Code, TotalCreditHours, CourseType, TheoryCreditHours, LabCreditHours, Description, IsActive
Intro to Programming, CSC101, 3, Theory, 3, 0, Basic programming concepts, true
Digital Logic Design, CSC102, 4, Lab, 3, 1, Logic gates and circuits, yes`}
                </pre>
                <p className="mt-2 text-xs text-gray-600 whitespace-pre-line">
                  • <strong>CourseType</strong> must be Theory or Lab
                  (case-insensitive).
                  {"\n"}• <strong>TotalCreditHours</strong> must equal
                  TheoryCreditHours + LabCreditHours.
                  {"\n"}• <strong>Code</strong> must follow AAA000 (e.g.,
                  CSC101).
                  {"\n"}• <strong>IsActive</strong> accepts:
                  true/false, yes/no, 1/0, active/inactive.
                  {"\n"}• Descriptions with commas are supported when using
                  Excel or properly quoted CSV.
                </p>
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
                    {bulkSummary.success} success,{" "}
                    {bulkSummary.failed} failed,{" "}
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
                          <td className="border-b p-1">
                            {r.row}
                          </td>
                          <td className="border-b p-1">
                            {r.status === "success" ? (
                              <span className="text-green-600">
                                Success
                              </span>
                            ) : r.status === "skipped" ? (
                              <span className="text-gray-500">
                                Skipped
                              </span>
                            ) : (
                              <span className="text-red-600">
                                Failed
                              </span>
                            )}
                          </td>
                          <td className="border-b p-1">
                            {r.reason ||
                              r.code ||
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
