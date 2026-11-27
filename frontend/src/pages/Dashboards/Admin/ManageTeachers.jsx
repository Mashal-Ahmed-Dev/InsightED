
import { useState, useEffect } from "react";
import {
  getTeachers,
  deleteTeacher,
  bulkUploadTeachers,
} from "../../../api/teachersApi";
import DashboardTable from "../../../components/DashboardTable";
import SearchBar from "../../../components/SearchBar";
import Pagination from "../../../components/Pagination";
import Modal from "../../../components/Modal";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import AddTeacherForm from "../../../components/AddTeacherForm";
import Toast from "../../../components/Toast";
import {
  Edit,
  Trash2,
  Plus,
  UserCheck,
  Upload,
  Download,
} from "lucide-react";
import * as XLSX from "xlsx";

export default function ManageTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTeachers, setTotalTeachers] = useState(0); // kept in case you use later
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [deletingTeacher, setDeletingTeacher] = useState(null);
  const [toast, setToast] = useState(null);

  // Bulk upload states
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResults, setBulkResults] = useState([]);
  const [bulkMessage, setBulkMessage] = useState("");
  const [bulkError, setBulkError] = useState("");

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const params = {
        search: searchTerm,
        page: currentPage,
        limit: 5,
      };
      const data = await getTeachers(params);
      setTeachers(data.teachers);
      setTotalPages(data.totalPages);
      setTotalTeachers(data.totalTeachers);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [searchTerm, currentPage]);

  const resetBulkState = () => {
    setIsBulkModalOpen(false);
    setBulkFile(null);
    setBulkResults([]);
    setBulkMessage("");
    setBulkError("");
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      setBulkError("Please select a file first.");
      return;
    }

    try {
      setBulkUploading(true);
      setBulkError("");
      setBulkMessage("");
      setBulkResults([]);

      const formData = new FormData();
      formData.append("file", bulkFile);

      const res = await bulkUploadTeachers(formData);

      setBulkMessage(res.message || "Bulk teacher upload completed");
      setBulkResults(res.results || []);

      fetchTeachers();
      setToast({ type: "success", message: "Bulk teacher upload completed" });
    } catch (err) {
      setBulkError(
        err.response?.data?.message ||
        "Bulk upload failed. Check file format and try again."
      );
    } finally {
      setBulkUploading(false);
    }
  };

  const handleDownloadTemplateCsv = () => {
    const header =
      "cnic,name,department,designation,program,username,password,status";
    const exampleRow =
      "12345-1234567-1,Dr. Ali Khan,Department of Computer Sciences,Assistant Professor,BS Software Engineering,ali.khan@example.com,Temp@123,Active";

    const csvContent = [header, exampleRow].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "teachers_bulk_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTemplateExcel = () => {
    const data = [
      [
        "cnic",
        "name",
        "department",
        "designation",
        "program",
        "username",
        "password",
        "status",
      ],
      [
        "12345-1234567-1",
        "Dr. Ali Khan",
        "Department of Computer Sciences",
        "Assistant Professor",
        "BS Software Engineering",
        "ali.khan@example.com",
        "Temp@123",
        "Active",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "teachers_bulk_template.xlsx");
  };

  const columns = [
    { key: "userId", label: "CNIC" },
    { key: "name", label: "Name" },
    { key: "department", label: "Department" },
    { key: "designation", label: "Designation" },
    { key: "program", label: "Program" },
    { key: "username", label: "Username" },
    { key: "role", label: "Role" },
    { key: "status", label: "Status" },
  ];

  const actions = [
    {
      icon: Edit,
      onClick: (t) => {
        setEditingTeacher(t);
        setIsAddModalOpen(true);
      },
    },
    {
      icon: Trash2,
      onClick: (t) => setDeletingTeacher(t),
      className: "text-red-500",
    },
  ];

  if (loading)
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <p className="text-gray-500 text-center">Loading...</p>
          </div>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              Error: {error}
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Top Section */}
        <div className="bg-white shadow-lg rounded-xl p-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center">
              <UserCheck className="text-indigo-600 h-8 w-8 mr-3" />
              <div>
                <h2 className="text-3xl font-bold text-gray-900">
                  Manage Teachers
                </h2>
                {/* Total count removed as requested */}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setIsBulkModalOpen(true)}
                className="px-4 py-2 border border-indigo-300 text-indigo-700 bg-white rounded-lg shadow hover:bg-indigo-50 flex items-center"
              >
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload (CSV/Excel)
              </button>

              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg flex items-center hover:bg-indigo-700"
              >
                <Plus className="h-5 w-5 mr-2" />
                Create New Account
              </button>
            </div>
          </div>

          <div className="mt-6">
            <SearchBar onSearch={setSearchTerm} />
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white shadow-lg rounded-xl overflow-hidden mb-8">
          <DashboardTable columns={columns} data={teachers} actions={actions} />

          {/* Stylized Pagination */}
          <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center justify-center">
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        </div>

        {/* Add/Edit Teacher Modal */}
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingTeacher(null);
          }}
          title={editingTeacher ? "Edit Teacher" : "Add New Teacher"}
        >
          <AddTeacherForm
            initialData={editingTeacher}
            isEdit={!!editingTeacher}
            onClose={() => {
              setIsAddModalOpen(false);
              setEditingTeacher(null);
            }}
            onSuccess={() => {
              fetchTeachers();
              setToast({
                type: "success",
                message: `Teacher ${editingTeacher ? "updated" : "created"
                  } successfully`,
              });
            }}
          />
        </Modal>

        {/* BULK UPLOAD MODAL */}
        <Modal
          isOpen={isBulkModalOpen}
          onClose={resetBulkState}
          title="Bulk Upload Teachers (CSV / Excel)"
        >
          <div className="space-y-4 text-sm">
            {/* Info Box */}
            <div className="bg-indigo-50 border border-indigo-100 text-indigo-800 px-3 py-2 rounded">
              <p className="font-semibold">Required columns:</p>
              <pre className="bg-white p-2 rounded text-xs border mt-1">{`cnic,name,department,designation,program,username,password`}</pre>

              <p className="text-xs mt-2">
                • Supported: .csv, .xlsx, .xls <br />
                • CNIC format must be 00000-0000000-0 <br />
                • Department must be valid <br />
                • Program must exist & active <br />
                • Status: Active or Inactive (default Active) <br />
                • If password is empty → <code>Temp@123</code>
              </p>
            </div>

            {/* File Input */}
            <div>
              <label className="font-medium">Choose file</label>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setBulkFile(e.target.files[0] || null)}
                className="block w-full mt-1 text-sm file:bg-indigo-50 file:text-indigo-700 file:px-4 file:py-2 file:rounded cursor-pointer"
              />

              {/* Download template buttons */}
              <div className="flex gap-2 mt-3">
                <button
                  onClick={handleDownloadTemplateCsv}
                  className="text-xs px-3 py-2 border rounded bg-white hover:bg-gray-50 flex items-center"
                >
                  <Download className="h-3 w-3 mr-1" /> CSV Template
                </button>

                <button
                  onClick={handleDownloadTemplateExcel}
                  className="text-xs px-3 py-2 border rounded bg-white hover:bg-gray-50 flex items-center"
                >
                  <Download className="h-3 w-3 mr-1" /> Excel Template
                </button>
              </div>
            </div>

            {/* Error / Success */}
            {bulkError && (
              <div className="text-xs bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
                {bulkError}
              </div>
            )}

            {bulkMessage && (
              <div className="text-xs bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded">
                {bulkMessage}
              </div>
            )}

            {/* BUTTONS: Upload + Cancel */}
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={resetBulkState}
                className="px-4 py-2 text-sm border rounded bg-gray-100 hover:bg-gray-200"
              >
                Cancel
              </button>

              <button
                onClick={handleBulkUpload}
                disabled={bulkUploading}
                className="px-4 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-60"
              >
                {bulkUploading ? "Uploading..." : "Upload"}
              </button>
            </div>

            {/* Results Table */}
            {bulkResults.length > 0 && (
              <div className="border rounded max-h-64 overflow-auto mt-4">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="p-2 text-left">Row</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Reason</th>
                    </tr>
                  </thead>

                  <tbody>
                    {bulkResults.map((r, i) => (
                      <tr key={i} className="border-b">
                        <td className="p-2">{r.row}</td>
                        <td
                          className={`p-2 ${r.status === "success"
                            ? "text-green-600"
                            : r.status === "skipped"
                              ? "text-gray-500"
                              : "text-red-600"
                            }`}
                        >
                          {r.status}
                        </td>
                        <td className="p-2">{r.reason || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>

        {/* Delete Modal */}
        {deletingTeacher && (
          <ConfirmDeleteModal
            item={deletingTeacher}
            itemName={deletingTeacher.name}
            onCancel={() => setDeletingTeacher(null)}
            onConfirm={async () => {
              try {
                await deleteTeacher(deletingTeacher.userId);
                setToast({
                  type: "success",
                  message: "Teacher deleted successfully",
                });
                fetchTeachers();
                setDeletingTeacher(null);
              } catch (err) {
                const errorMsg = err.response?.data?.message || err.message;
                setToast({ type: "error", message: errorMsg });
              }
            }}
          />
        )}

        {/* Toast Notification */}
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
