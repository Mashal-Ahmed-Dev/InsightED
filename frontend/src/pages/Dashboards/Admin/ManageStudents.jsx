// import { useState, useEffect } from "react";
// import { getStudents, deleteStudent } from "../../../api/studentsApi";
// import DashboardTable from "../../../components/DashboardTable";
// import SearchBar from "../../../components/SearchBar";
// import Pagination from "../../../components/Pagination";
// import Modal from "../../../components/Modal";
// import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
// import AddStudentForm from "../../../components/AddStudentForm";
// import UpdateStudentForm from "../../../components/UpdateStudentForm";
// import { Edit, Trash2, Plus, Users } from "lucide-react";

// export default function ManageStudents() {
//   const [students, setStudents] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [currentPage, setCurrentPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalStudents, setTotalStudents] = useState(0);
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
//   const [selectedStudent, setSelectedStudent] = useState(null);
//   const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

//   const fetchStudents = async () => {
//     try {
//       setLoading(true);
//       const params = {
//         search: searchTerm,
//         page: currentPage,
//         limit: 5,
//       };
//       const data = await getStudents(params);
//       setStudents(data.students);
//       setTotalPages(data.totalPages);
//       setTotalStudents(data.totalStudents);
//       setError(null);
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchStudents();
//   }, [searchTerm, currentPage]);

//   const handleSearch = (term) => {
//     setSearchTerm(term);
//     setCurrentPage(1); // Reset to first page on search
//   };

//   const handlePageChange = (page) => {
//     setCurrentPage(page);
//   };

//   const openModal = () => setIsModalOpen(true);
//   const closeModal = () => setIsModalOpen(false);

//   const handleUpdate = (student) => {
//     setSelectedStudent(student);
//     setIsUpdateModalOpen(true);
//   };

//   const handleDelete = (student) => {
//     setSelectedStudent(student);
//     setIsDeleteModalOpen(true);
//   };

//   const confirmDelete = async () => {
//     try {
//       await deleteStudent(selectedStudent.userId);
//       fetchStudents();
//       setIsDeleteModalOpen(false);
//     } catch (error) {
//       console.error("Delete failed", error);
//     }
//   };

//   const closeUpdateModal = () => setIsUpdateModalOpen(false);

//   const columns = [
//     { key: 'registrationNumber', label: 'Student Registration Number' },
//     { key: 'name', label: 'Name' },
//     { key: 'program', label: 'Program' },
//     { key: 'department', label: 'Department' },
//     { key: 'batch', label: 'Batch' },
//     { key: 'userId', label: 'UserId' },
//     { key: 'username', label: 'Username' },
//     { key: 'role', label: 'Role' },
//     { key: 'status', label: 'Status' },
//   ];

//   const actions = [
//     { icon: Edit, onClick: handleUpdate, title: 'Update', className: 'text-primary hover:text-primary-dark p-1' },
//     { icon: Trash2, onClick: handleDelete, title: 'Delete', className: 'text-red-500 hover:text-red-700 p-1' },
//   ];

//   if (loading) return (
//     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
//       <div className="max-w-7xl mx-auto">
//         <div className="bg-white rounded-xl shadow-lg p-8">
//           <p className="text-gray-500 text-center">Loading...</p>
//         </div>
//       </div>
//     </div>
//   );

//   if (error) return (
//     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
//       <div className="max-w-7xl mx-auto">
//         <div className="bg-white rounded-xl shadow-lg p-8">
//           <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
//             Error: {error}
//           </div>
//         </div>
//       </div>
//     </div>
//   );

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
//       <div className="max-w-7xl mx-auto">
//         <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
//           <div className="flex items-center justify-between mb-6">
//             <div className="flex items-center">
//               <Users className="h-8 w-8 text-indigo-600 mr-3" />
//               <h2 className="text-3xl font-bold text-gray-900">Manage Students</h2>
//             </div>
//             <button
//               onClick={openModal}
//               className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
//             >
//               <Plus className="h-5 w-5 mr-2" />
//               Create New Account
//             </button>
//           </div>

//           <div className="mb-8">
//             <SearchBar onSearch={handleSearch} />
//           </div>

//           <div className="bg-white rounded-xl shadow-lg overflow-hidden">
//             <div className="px-6 py-4 border-b border-gray-200">
//               <h3 className="text-lg font-medium text-gray-900">Students</h3>
//             </div>
//             <DashboardTable columns={columns} data={students} actions={actions} />

//             {totalPages > 1 && (
//               <div className="px-6 py-4 border-t border-gray-200">
//                 <Pagination
//                   page={currentPage}
//                   totalPages={totalPages}
//                   onPageChange={handlePageChange}
//                 />
//               </div>
//             )}
//           </div>
//         </div>

//         <Modal isOpen={isModalOpen} onClose={closeModal} title="Add New Student">
//           <AddStudentForm onClose={closeModal} onSuccess={fetchStudents} />
//         </Modal>

//         <Modal isOpen={isUpdateModalOpen} onClose={closeUpdateModal} title="Update Student">
//           <UpdateStudentForm student={selectedStudent} onClose={closeUpdateModal} onSuccess={fetchStudents} />
//         </Modal>

//         {isDeleteModalOpen && (
//           <ConfirmDeleteModal
//             item={selectedStudent}
//             itemName={selectedStudent.name}
//             onCancel={() => setIsDeleteModalOpen(false)}
//             onConfirm={confirmDelete}
//           />
//         )}
//       </div>
//     </div>
//   );
// }
import { useState, useEffect } from "react";
import {
  getStudents,
  deleteStudent,
  bulkUploadStudents,
} from "../../../api/studentsApi";
import DashboardTable from "../../../components/DashboardTable";
import SearchBar from "../../../components/SearchBar";
import Pagination from "../../../components/Pagination";
import Modal from "../../../components/Modal";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import AddStudentForm from "../../../components/AddStudentForm";
import UpdateStudentForm from "../../../components/UpdateStudentForm";
import { Edit, Trash2, Plus, Users, Upload, Download } from "lucide-react";
import * as XLSX from "xlsx"; // ⭐ for Excel template generation

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Bulk upload state
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResults, setBulkResults] = useState([]);
  const [bulkMessage, setBulkMessage] = useState("");
  const [bulkError, setBulkError] = useState("");

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = {
        search: searchTerm,
        page: currentPage,
        limit: 10,
      };
      const data = await getStudents(params);
      setStudents(data.students);
      setTotalPages(data.totalPages);
      setTotalStudents(data.totalStudents);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, currentPage]);

  const handleSearch = (term) => {
    setSearchTerm(term);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const handleUpdate = (student) => {
    setSelectedStudent(student);
    setIsUpdateModalOpen(true);
  };

  const handleDelete = (student) => {
    setSelectedStudent(student);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteStudent(selectedStudent._id);
      fetchStudents();
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  const closeUpdateModal = () => setIsUpdateModalOpen(false);

  const columns = [
    { key: "registrationNumber", label: "Student Registration Number" },
    { key: "name", label: "Name" },
    { key: "program", label: "Program" },
    { key: "department", label: "Department" },
    { key: "batch", label: "Batch" },
    { key: "userId", label: "UserId" },
    { key: "username", label: "Username" },
    { key: "role", label: "Role" },
    { key: "status", label: "Status" },
  ];

  const actions = [
    {
      icon: Edit,
      onClick: handleUpdate,
      title: "Update",
      className: "text-primary hover:text-primary-dark p-1",
    },
    {
      icon: Trash2,
      onClick: handleDelete,
      title: "Delete",
      className: "text-red-500 hover:text-red-700 p-1",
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

  // Bulk upload submit
  const handleBulkUpload = async () => {
    if (!bulkFile) {
      setBulkError("Please select a CSV or Excel file first.");
      setBulkMessage("");
      setBulkResults([]);
      return;
    }

    try {
      setBulkUploading(true);
      setBulkError("");
      setBulkMessage("");
      setBulkResults([]);

      const formData = new FormData();
      formData.append("file", bulkFile);

      const res = await bulkUploadStudents(formData);

      setBulkMessage(res.message || "Bulk upload completed");
      setBulkResults(res.results || []);

      fetchStudents();
    } catch (err) {
      console.error("Bulk upload failed", err);
      setBulkError(
        err.response?.data?.message ||
        "Bulk upload failed. Please check the file format and try again."
      );
    } finally {
      setBulkUploading(false);
    }
  };

  // CSV template
  const handleDownloadTemplateCsv = () => {
    const header =
      "registrationNumber,name,program,department,batch,username,cnic,password,status";
    const exampleRow =
      "FA23-BSE-001,Ali Khan,BSE,Computer Science,Spring-2023,ali@example.com,12345-1234567-1,Temp@123,Active";

    const csvContent = [header, exampleRow].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "students_bulk_template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // Excel template (.xlsx)
  const handleDownloadTemplateExcel = () => {
    const data = [
      [
        "registrationNumber",
        "name",
        "program",
        "department",
        "batch",
        "username",
        "cnic",
        "password",
        "status",
      ],
      [
        "FA23-BSE-001",
        "Ali Khan",
        "BSE",
        "Computer Science",
        "Spring-2023",
        "ali@example.com",
        "12345-1234567-1",
        "Temp@123",
        "Active",
      ],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "StudentsTemplate");

    const wbout = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([wbout], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "students_bulk_template.xlsx";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-indigo-600 mr-3" />
              <div>
                <h2 className="text-3xl font-bold text-gray-900">
                  Manage Students
                </h2>
                <p className="text-sm text-gray-500">
                  Total students: {totalStudents}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setIsBulkModalOpen(true)}
                className="inline-flex items-center px-4 py-2 border border-indigo-200 text-sm font-medium rounded-lg shadow-sm text-indigo-700 bg-white hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
              >
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload (CSV / Excel)
              </button>

              <button
                onClick={openModal}
                className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
              >
                <Plus className="h-5 w-5 mr-2" />
                Create New Account
              </button>
            </div>
          </div>

          <div className="mb-8">
            <SearchBar onSearch={handleSearch} />
          </div>

          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Students</h3>
            </div>
            <DashboardTable columns={columns} data={students} actions={actions} />

            <div className="px-6 py-4 border-t border-gray-200 flex justify-center">
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          </div>
        </div>

        <Modal isOpen={isModalOpen} onClose={closeModal} title="Add New Student">
          <AddStudentForm onClose={closeModal} onSuccess={fetchStudents} />
        </Modal>

        <Modal
          isOpen={isUpdateModalOpen}
          onClose={closeUpdateModal}
          title="Update Student"
        >
          <UpdateStudentForm
            student={selectedStudent}
            onClose={closeUpdateModal}
            onSuccess={fetchStudents}
          />
        </Modal>

        {isDeleteModalOpen && (
          <ConfirmDeleteModal
            item={selectedStudent}
            itemName={selectedStudent?.name}
            onCancel={() => setIsDeleteModalOpen(false)}
            onConfirm={confirmDelete}
          />
        )}

        <Modal
          isOpen={isBulkModalOpen}
          onClose={() => {
            setIsBulkModalOpen(false);
            setBulkFile(null);
            setBulkResults([]);
            setBulkMessage("");
            setBulkError("");
          }}
          title="Bulk Upload Students (CSV / Excel)"
        >
          <div className="space-y-4 text-sm">
            <div className="bg-indigo-50 border border-indigo-100 text-indigo-800 px-3 py-2 rounded-lg">
              <p className="font-semibold text-sm mb-1">
                Required columns (header row):
              </p>
              <pre className="bg-white text-xs p-2 rounded border border-indigo-100 overflow-x-auto">
                {`registrationNumber,name,program,batch,username,cnic,password`}
              </pre>
              <p className="text-xs mt-1 mb-2 font-medium">
                Note: Department is auto-detected from Program.
              </p>
              <p className="mt-2 text-xs text-indigo-700">
                • <strong>File types supported:</strong> .csv, .xlsx, .xls <br />
                • <strong>Batch format:</strong> Spring-YYYY or Fall-YYYY <br />
                • <strong>CNIC format:</strong> 00000-0000000-0 <br />
                • <strong>Status:</strong> Active or Inactive (default Active) <br />
                • If <code>password</code> is empty, a default password (
                <code>Temp@123</code>) will be used.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label className="block text-sm font-medium text-gray-700">
                Choose file
              </label>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setBulkFile(file);
                  setBulkResults([]);
                  setBulkMessage("");
                  setBulkError("");
                }}
                className="block w-full text-sm text-gray-900 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />

              <div className="flex flex-wrap gap-2 mt-2">
                <button
                  type="button"
                  onClick={handleDownloadTemplateCsv}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded-lg shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download Template (CSV)
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTemplateExcel}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded-lg shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download Template (Excel)
                </button>
              </div>
            </div>

            {bulkError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-xs">
                {bulkError}
              </div>
            )}

            {bulkMessage && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded text-xs">
                {bulkMessage}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleBulkUpload}
                disabled={bulkUploading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                {bulkUploading ? "Uploading..." : "Upload"}
              </button>
            </div>

            {bulkResults.length > 0 && (
              <div className="border border-gray-200 rounded-lg max-h-64 overflow-auto">
                <table className="min-w-full divide-y divide-gray-200 text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">
                        Row
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">
                        Status
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">
                        Reason
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {bulkResults.map((r, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-1 text-gray-700">{r.row}</td>
                        <td
                          className={`px-3 py-1 font-medium ${r.status === "success"
                            ? "text-green-600"
                            : r.status === "skipped"
                              ? "text-gray-500"
                              : "text-red-600"
                            }`}
                        >
                          {r.status}
                        </td>
                        <td className="px-3 py-1 text-gray-600">
                          {r.reason ||
                            (r.errors
                              ? Object.entries(r.errors)
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(", ")
                              : "-")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      </div>
    </div>
  );
}
