import { useEffect, useState } from "react";
import { getCourses } from "../../../api/coursesApi";
import { getTeachers } from "../../../api/teachersApi";
import { listAssignments, assignInstructor, unassignInstructor } from "../../../api/assignmentsApi";
import { UserCheck, BookOpen, Users, CheckCircle, AlertCircle, Edit, Trash2 } from "lucide-react";
import Toast from "../../../components/Toast";
import DashboardTable from "../../../components/DashboardTable";
import Pagination from "../../../components/Pagination";
import Modal from "../../../components/Modal";

/**
 * Safely unwraps various API response formats into plain arrays.
 * Works with: {ok:true,data:[…]}, {teachers:[…]}, or direct array responses.
 */
const unwrapArray = (res, key) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (res.data && Array.isArray(res.data)) return res.data;
  if (res[key] && Array.isArray(res[key])) return res[key];
  if (res.data && res.data[key] && Array.isArray(res.data[key])) return res.data[key];
  return [];
};

export default function AssignCourses() {
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [allAssignments, setAllAssignments] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalAssignments, setTotalAssignments] = useState(0);
  const [form, setForm] = useState({ courseId: "", teacherId: "" });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);



  async function load() {
    setLoading(true);
    setMsg("");
    try {
      const [c, t, a, all] = await Promise.all([
        getCourses({ limit: 1000 }),
        getTeachers({ page: 1, limit: 1000, status: "active" }),
        listAssignments({ page: currentPage, limit: 10 }),
        listAssignments({ limit: 10000 }) // Fetch all for filtering
      ]);

      setCourses(unwrapArray(c, "courses"));
      setTeachers(unwrapArray(t, "teachers"));

      const assignmentsData = unwrapArray(a, "assignments") || unwrapArray(a, "data");
      setAssignments(assignmentsData);

      // Set all assignments for filtering
      const allData = unwrapArray(all, "assignments") || unwrapArray(all, "data");
      setAllAssignments(allData);

      if (a.pagination) {
        setTotalPages(a.pagination.totalPages);
        setTotalAssignments(a.pagination.total);
        setCurrentPage(a.pagination.currentPage);
      } else {
        // Fallback if pagination metadata is missing
        setTotalAssignments(allData.length);
      }
    } catch (err) {
      console.error("❌ Failed to load data:", err);
      setMsg("Error loading data. Check backend connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [currentPage]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.courseId || !form.teacherId) {
      setToast({ type: "error", message: "Please select both course and instructor." });
      return;
    }

    setSaving(true);
    try {
      const res = await assignInstructor(form);
      setToast({ type: "success", message: res.message || "Assignment saved successfully!" });
      setForm({ courseId: "", teacherId: "" });
      await load();
    } catch (err) {
      console.error(err);
      setToast({ type: "error", message: "Failed to assign instructor." });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (assignment) => {
    setEditing(assignment);
    setForm({
      courseId: assignment.course?._id || assignment.courseId,
      teacherId: assignment.teacher?._id || assignment.teacherId
    });
    setIsModalOpen(true);
  };

  const handleDelete = (assignment) => {
    setDeleting(assignment);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      await unassignInstructor({ courseId: deleting.course?._id || deleting.courseId, teacherId: deleting.teacher?._id || deleting.teacherId });
      setToast({ type: "success", message: "Assignment removed successfully!" });
      await load();
    } catch (err) {
      console.error(err);
      setToast({ type: "error", message: "Failed to remove assignment." });
    } finally {
      setDeleting(null);
      setIsDeleteModalOpen(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!form.courseId || !form.teacherId) {
      setToast({ type: "error", message: "Please select both course and instructor." });
      return;
    }

    setSaving(true);
    try {
      const oldCourseId = editing.course?._id || editing.courseId;
      const oldTeacherId = editing.teacher?._id || editing.teacherId;

      if (form.courseId !== oldCourseId) {
        // If course changed, unassign from old course
        await unassignInstructor({ courseId: oldCourseId, teacherId: oldTeacherId });
      }
      // Assign the new one (backend handles update if same course)
      const res = await assignInstructor(form);
      setToast({ type: "success", message: res.message || "Assignment updated successfully!" });
      setForm({ courseId: "", teacherId: "" });
      setEditing(null);
      setIsModalOpen(false);
      await load();
    } catch (err) {
      console.error(err);
      setToast({ type: "error", message: "Failed to update assignment." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600 rounded-lg">
              <UserCheck className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Assign Courses to Instructors</h1>
              <p className="text-gray-600">Manage course assignments and instructor responsibilities</p>
            </div>
          </div>
        </div>

        {/* Assignment Form */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Assignment</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Select Course</label>
                <div className="relative">
                  <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <select
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    value={form.courseId}
                    onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                    required
                  >
                    <option value="">Choose a course...</option>
                    {courses
                      .filter(c => {
                        const isAssigned = allAssignments.some(a => (a.course?._id || a.courseId) === c._id);
                        return (!isAssigned && c.isActive) || c._id === form.courseId;
                      })
                      .map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.title} ({c.code})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Select Instructor</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <select
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    required
                  >
                    <option value="">Choose an instructor...</option>
                    {teachers
                      .filter(t => {
                        const isAssigned = allAssignments.some(a => (a.teacher?._id || a.teacherId) === t._id);
                        return !isAssigned || t._id === form.teacherId;
                      })
                      .map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.name} — {t.username}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || loading}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <UserCheck size={20} />
                    Assign Course
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Current Assignments */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Current Assignments</h2>
                <p className="text-sm text-gray-600">View all course-instructor assignments</p>
              </div>
            </div>
            <div className="text-sm text-gray-500">
              {totalAssignments} assignment{totalAssignments !== 1 ? 's' : ''} total
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading assignments...</span>
            </div>
          ) : assignments.length > 0 ? (
            <>
              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Assignments</h3>
                </div>
                <DashboardTable
                  columns={[
                    { key: 'courseTitle', label: 'Course Title' },
                    { key: 'courseCode', label: 'Course Code' },
                    { key: 'teacherName', label: 'Instructor Name' },
                    { key: 'teacherUsername', label: 'Username' },
                  ]}
                  data={assignments.map((a) => {
                    const course = a.courseId || a.course;
                    const teacher = a.teacherId || a.teacher;
                    return {
                      ...a,
                      courseTitle: course?.title || "Unknown Course",
                      courseCode: course?.code || "N/A",
                      teacherName: teacher?.name || "Unknown",
                      teacherUsername: teacher?.username || "N/A",
                    };
                  })}
                  actions={[
                    { icon: Edit, onClick: handleEdit, title: 'Edit', className: 'text-blue-500 hover:text-blue-700 p-1' },
                    { icon: Trash2, onClick: handleDelete, title: 'Delete', className: 'text-red-500 hover:text-red-700 p-1' },
                  ]}
                />
              </div>
              <div className="flex justify-center mt-6">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 mb-2">No assignments yet</h3>
              <p className="text-gray-500">Create your first course assignment above to get started.</p>
            </div>
          )}
        </div>

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Edit Assignment">
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Select Course</label>
                <div className="relative">
                  <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <select
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    value={form.courseId}
                    onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                    required
                  >
                    <option value="">Choose a course...</option>
                    {courses.length > 0 ? (
                      courses.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.title} ({c.code})
                        </option>
                      ))
                    ) : (
                      <option disabled>No courses available</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Select Instructor</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <select
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    required
                  >
                    <option value="">Choose an instructor...</option>
                    {teachers.length > 0 ? (
                      teachers.map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.name} — {t.username}
                        </option>
                      ))
                    ) : (
                      <option disabled>No instructors available</option>
                    )}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <Edit size={16} />
                    Update Assignment
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Confirm Delete">
          <div className="space-y-4">
            <p className="text-gray-700">
              Are you sure you want to unassign <strong>{deleting?.teacher?.name || "this instructor"}</strong> from <strong>{deleting?.course?.title || "this course"}</strong>?
            </p>
            <p className="text-sm text-gray-500">
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </div>
        </Modal>

        {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    </div>
  );
}
