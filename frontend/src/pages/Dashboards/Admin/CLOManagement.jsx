
// import { useState, useEffect, useRef } from "react";
// import { getCourses } from "../../../api/coursesApi";
// import { getClos, createClo, updateClo, deleteClo } from "../../../api/cloApi";
// import {
//   fetchDepartments as fetchDepartmentsApi,
//   fetchGraduateAttributes,
// } from "../../../api/graduateAttributesApi";
// import Modal from "../../../components/Modal";
// import Toast from "../../../components/Toast";
// import { Plus, Edit, Trash2 } from "lucide-react";

// export default function CLOManagement() {
//   const [courses, setCourses] = useState([]);
//   const [departments, setDepartments] = useState([]);
//   const [selectedCourse, setSelectedCourse] = useState("");
//   const [selectedDepartment, setSelectedDepartment] = useState("");
//   const [courseDetails, setCourseDetails] = useState(null);
//   const [clos, setClos] = useState({ theoryClos: [], labClos: [] });
//   const [gas, setGas] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [modalOpen, setModalOpen] = useState(false);
//   const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
//   const [deleteModalOpen, setDeleteModalOpen] = useState(false);
//   const [editingClo, setEditingClo] = useState(null);
//   const [deletingClo, setDeletingClo] = useState(null);
//   const [toast, setToast] = useState(null);
//   const [errors, setErrors] = useState({});


//   const [formData, setFormData] = useState({
//     type: "theory",
//     cloId: "",
//     description: "",
//     bloom: "",
//     graduateAttributes: [],
//   });

//   const descriptionRef = useRef(null);

//   useEffect(() => {
//     fetchCourses();
//     fetchDepartments();
//   }, []);

//   useEffect(() => {
//     if (selectedDepartment) fetchGAs();
//   }, [selectedDepartment]);

//   useEffect(() => {
//     if (selectedCourse) {
//       const course = courses.find((c) => c._id === selectedCourse);
//       setCourseDetails(course);
//       fetchClos(selectedCourse);
//     } else {
//       setCourseDetails(null);
//     }
//   }, [selectedCourse, courses]);

//   useEffect(() => {
//     if (modalOpen && modalMode === 'edit') {
//       setTimeout(() => {
//         if (descriptionRef.current) {
//           descriptionRef.current.focus();
//         }
//       }, 100);
//     }
//   }, [modalOpen, modalMode]);

//   useEffect(() => {
//     if (modalOpen && modalMode === "edit" && gas.length > 0 && editingClo) {
//       const normalized = editingClo.graduateAttributes.map((ga) => {
//         if (typeof ga === "object" && ga.gaId) return `GA-${ga.gaId}`;
//         if (typeof ga === "number") return `GA-${ga}`;
//         if (typeof ga === "string") return ga.startsWith("GA-") ? ga : `GA-${ga}`;
//         return ga;
//       });
//       setFormData((prev) => ({ ...prev, graduateAttributes: normalized }));
//     }
//   }, [gas]);





//   const fetchCourses = async () => {
//     try {
//       const res = await getCourses();
//       if (res.ok) setCourses(res.data);
//     } catch {
//       showToast("Failed to load courses", "error");
//     }
//   };

//   const fetchDepartments = async () => {
//     try {
//       const res = await fetchDepartmentsApi();
//       setDepartments((res.data || []).map((dept) => dept.trim()));
//     } catch {
//       showToast("Failed to load departments", "error");
//     }
//   };

//   const fetchGAs = async () => {
//     try {
//       const res = await fetchGraduateAttributes(selectedDepartment);
//       setGas(res.data || []);
//     } catch {
//       showToast("Failed to load graduate attributes", "error");
//       setGas([]);
//     }
//   };

//   const fetchClos = async (courseId) => {
//     setLoading(true);
//     try {
//       const res = await getClos(courseId);
//       if (res.ok) {
//         const sortedClos = {
//           theoryClos: res.data.theoryClos.sort((a, b) => parseInt(a.cloId.split('-')[1]) - parseInt(b.cloId.split('-')[1])),
//           labClos: res.data.labClos.sort((a, b) => parseInt(a.cloId.split('-')[1]) - parseInt(b.cloId.split('-')[1]))
//         };
//         setClos(sortedClos);
//       }
//     } catch {
//       showToast("Failed to load CLOs", "error");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const showToast = (message, type) => {
//     setToast({ message, type });
//     setTimeout(() => setToast(null), 3000);
//   };

//   const validateForm = () => {
//     const newErrors = {};

//     if (!formData.cloId) {
//       newErrors.cloId = "CLO ID is required";
//     } else if (!/^CLO-\d+$/.test(formData.cloId)) {
//       newErrors.cloId = "CLO ID must be in format CLO-1, CLO-2, etc.";
//     } else {
//       // Check for duplicate CLO ID within the course
//       const allClos = [...clos.theoryClos, ...clos.labClos];
//       const isDuplicate = allClos.some((clo) =>
//         clo.cloId === formData.cloId && (!editingClo || clo.cloId !== editingClo.cloId)
//       );
//       if (isDuplicate) {
//         newErrors.cloId = "CLO ID must be unique within the course";
//       }
//     }

//     if (!formData.description.trim()) {
//       newErrors.description = "Description is required";
//     }

//     if (!formData.bloom) {
//       newErrors.bloom = "Bloom level is required";
//     }

//     if (formData.graduateAttributes.length === 0) {
//       newErrors.graduateAttributes = "At least one graduate attribute must be selected";
//     }

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!selectedCourse) return;

//     if (!validateForm()) {
//       return;
//     }

//     const data = { ...formData, department: selectedDepartment };
//     try {
//       let res;
//       if (editingClo) {
//         res = await updateClo(selectedCourse, editingClo.cloId, data);
//       } else {
//         res = await createClo(selectedCourse, data);
//       }

//       if (res.ok) {
//         showToast(`CLO ${editingClo ? "updated" : "created"} successfully`, "success");
//         setModalOpen(false);
//         resetForm();
//         fetchClos(selectedCourse);
//       } else {
//         showToast(res.message, "error");
//       }
//     } catch {
//       showToast("Operation failed", "error");
//     }
//   };

//   const handleDelete = async (cloId, type) => {
//     try {
//       const res = await deleteClo(selectedCourse, cloId, type);
//       if (res.ok) {
//         showToast("CLO deleted successfully", "success");
//         fetchClos(selectedCourse);
//       } else {
//         showToast(res.message, "error");
//       }
//     } catch {
//       showToast("Delete failed", "error");
//     }
//   };

//   const resetForm = () => {
//     setFormData({
//       type: "theory",
//       cloId: "",
//       description: "",
//       bloom: "",
//       graduateAttributes: [],
//     });
//     setEditingClo(null);
//     setModalMode('add');
//     setErrors({});
//   };

//   const handleCheckboxChange = (e) => {
//     const { checked, value } = e.target;
//     setFormData((prev) => ({
//       ...prev,
//       graduateAttributes: checked
//         ? [...prev.graduateAttributes, value]
//         : prev.graduateAttributes.filter((id) => id !== value),
//     }));
//   };

//   const openEditModal = async (clo, type) => {
//     if (gas.length === 0) {
//       showToast("Graduate Attributes not loaded yet", "error");
//       return;
//     }

//     try {
//       // Fetch fresh CLO data directly to ensure accurate graduate attributes
//       const res = await getClos(selectedCourse);
//       if (!res.ok) {
//         showToast("Failed to load CLO data", "error");
//         return;
//       }

//       const currentClo = res.data.theoryClos.find(c => c.cloId === clo.cloId) || res.data.labClos.find(c => c.cloId === clo.cloId);
//       if (!currentClo) {
//         showToast("CLO not found", "error");
//         return;
//       }

//       // Use the fresh graduateAttributes from the CLO data to identify which GAs belong to it
//       const normalizedGAs = currentClo.graduateAttributes.map((ga) => {
//         if (typeof ga === "number") return `GA-${ga}`;
//         if (typeof ga === "object" && ga.gaId) return `GA-${ga.gaId}`;
//         if (typeof ga === "string") {
//           if (ga.startsWith("GA-")) return ga;
//           const found = gas.find((g) => g.graduateAttribute === ga);
//           return found ? `GA-${found.gaId}` : ga;
//         }
//         return ga;
//       }).filter(Boolean);

//       setEditingClo({ ...currentClo, type });
//       setFormData({ ...currentClo, type, graduateAttributes: normalizedGAs });
//       setModalMode("edit");
//       setModalOpen(true);

//       // Force re-render to apply checkbox preselection
//       setTimeout(() => {
//         setFormData((prev) => ({ ...prev }));
//       }, 100);

//       // After setFormData(...)
//       setTimeout(() => {
//         // Ensure gas is still up to date
//         setFormData((prev) => {
//           const validated = prev.graduateAttributes.filter((gaId) =>
//             gas.some((g) => `GA-${g.gaId}` === gaId)
//           );
//           return { ...prev, graduateAttributes: validated };
//         });
//       }, 200);

//       // Update the UI state with the fresh data
//       const sortedClos = {
//         theoryClos: res.data.theoryClos.sort((a, b) => parseInt(a.cloId.split('-')[1]) - parseInt(b.cloId.split('-')[1])),
//         labClos: res.data.labClos.sort((a, b) => parseInt(a.cloId.split('-')[1]) - parseInt(b.cloId.split('-')[1]))
//       };
//       setClos(sortedClos);
//     } catch {
//       showToast("Failed to load CLO data", "error");
//     }
//   };

//   const openAddModal = () => {
//     setFormData((prev) => ({ ...prev, type: "theory" }));
//     setModalMode('add');
//     setModalOpen(true);
//   };

//   const openDeleteModal = (cloId, type) => {
//     setDeletingClo({ cloId, type });
//     setDeleteModalOpen(true);
//   };

//   const bloomLevels = [
//     "Remembering",
//     "Understanding",
//     "Applying",
//     "Analyzing",
//     "Evaluating",
//     "Creating",
//   ];

//   const typeOptions =
//     courseDetails?.courseType === "Lab" ? ["theory", "lab"] : ["theory"];

//   return (
//     <div className="p-6">
//       <h1 className="text-2xl font-bold mb-4">CLO Management</h1>

//       {/* Department Selection */}
//       <div className="mb-4">
//         <label className="block text-sm font-medium mb-2">
//           Select Department
//         </label>
//         <select
//           value={selectedDepartment}
//           onChange={(e) => setSelectedDepartment(e.target.value.trim())}
//           className="w-full p-2 border rounded"
//         >
//           <option value="">Select a department</option>
//           {departments.map((dept) => (
//             <option key={dept} value={dept}>
//               {dept}
//             </option>
//           ))}
//         </select>
//       </div>

//       {/* Course Selection */}
//       <div className="mb-4">
//         <label className="block text-sm font-medium mb-2">Select Course</label>
//         <select
//           value={selectedCourse}
//           onChange={(e) => setSelectedCourse(e.target.value)}
//           className="w-full p-2 border rounded"
//         >
//           <option value="">Select a course</option>
//           {courses.map((course) => (
//             <option key={course._id} value={course._id}>
//               {course.code} - {course.title}
//             </option>
//           ))}
//         </select>
//       </div>

//       {/* Course Info */}
//       {courseDetails && (
//         <div className="mb-6 p-4 border rounded bg-gray-50">
//           <h2 className="text-lg font-semibold mb-2">Course Description</h2>
//           <p>
//             <strong>Course Code - Course Name:</strong> {courseDetails.code} -{" "}
//             {courseDetails.title}
//           </p>
//           <p>
//             <strong>Course Type:</strong> {courseDetails.courseType}
//           </p>
//           <p>
//             <strong>Total Credit Hours:</strong>{" "}
//             {courseDetails.totalCreditHours}
//           </p>
//           <p>
//             <strong>Theory Credit Hours:</strong>{" "}
//             {courseDetails.theoryCreditHours}
//           </p>
//           {courseDetails.courseType === "Lab" && (
//             <p>
//               <strong>Lab Credit Hours:</strong>{" "}
//               {courseDetails.labCreditHours}
//             </p>
//           )}
//         </div>
//       )}

//       {/* CLO Section with Add Button */}
//       {selectedDepartment && selectedCourse && (
//         <div className="mb-4 flex justify-between items-center">
//           <h2 className="text-lg font-semibold">CLOs</h2>

//           {gas.length === 0 && (
//             <p className="text-sm text-red-500 mr-4">
//               No graduate attributes found for this department.
//             </p>
//           )}

//           <button
//             onClick={openAddModal}
//             disabled={gas.length === 0}
//             title={
//               gas.length === 0
//                 ? "Cannot add CLOs without graduate attributes"
//                 : ""
//             }
//             className={`px-4 py-2 rounded flex items-center gap-2 ${gas.length === 0
//                 ? "bg-gray-400 text-gray-200 cursor-not-allowed"
//                 : "bg-blue-500 text-white hover:bg-blue-600"
//               }`}
//           >
//             <Plus size={16} /> Add
//           </button>
//         </div>
//       )}

//       {loading && <p>Loading CLOs...</p>}

//       {!loading && selectedCourse && (
//         <div className="space-y-6">
//           {/* Theory CLOs */}
//           <div>
//             <h3 className="text-md font-semibold mb-2">Theory CLOs</h3>
//             <div className="overflow-x-auto">
//               <table className="min-w-full border-collapse border border-gray-300">
//                 <thead>
//                   <tr className="bg-gray-100">
//                     <th className="border border-gray-300 px-4 py-2">CLO ID</th>
//                     <th className="border border-gray-300 px-4 py-2">
//                       Description
//                     </th>
//                     <th className="border border-gray-300 px-4 py-2">
//                       Bloom Level
//                     </th>
//                     <th className="border border-gray-300 px-4 py-2">
//                       Graduate Attributes
//                     </th>
//                     <th className="border border-gray-300 px-4 py-2">
//                       Actions
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {clos.theoryClos.length === 0 ? (
//                     <tr>
//                       <td
//                         colSpan="5"
//                         className="border border-gray-300 px-4 py-2 text-center text-gray-500"
//                       >
//                         No CLOs found
//                       </td>
//                     </tr>
//                   ) : (
//                     clos.theoryClos.map((clo) => (
//                       <tr key={clo.cloId}>
//                         <td className="border border-gray-300 px-4 py-2">
//                           {clo.cloId}
//                         </td>
//                         <td className="border border-gray-300 px-4 py-2">
//                           {clo.description}
//                         </td>
//                         <td className="border border-gray-300 px-4 py-2">
//                           {clo.bloom}
//                         </td>
//                         <td className="border border-gray-300 px-4 py-2">
//                           {clo.graduateAttributes.join(", ")}
//                         </td>
//                         <td className="border border-gray-300 px-4 py-2 flex gap-2">
//                           <button
//                             onClick={() => openEditModal(clo, "theory")}
//                             className="text-blue-500"
//                           >
//                             <Edit size={16} />
//                           </button>
//                           <button
//                             onClick={() =>
//                               openDeleteModal(clo.cloId, "theory")
//                             }
//                             className="text-red-500"
//                           >
//                             <Trash2 size={16} />
//                           </button>
//                         </td>
//                       </tr>
//                     ))
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>

//           {/* Lab CLOs */}
//           {courseDetails?.courseType === "Lab" && (
//             <div>
//               <h3 className="text-md font-semibold mb-2">Lab CLOs</h3>
//               <div className="overflow-x-auto">
//                 <table className="min-w-full border-collapse border border-gray-300">
//                   <thead>
//                     <tr className="bg-gray-100">
//                       <th className="border border-gray-300 px-4 py-2">
//                         CLO ID
//                       </th>
//                       <th className="border border-gray-300 px-4 py-2">
//                         Description
//                       </th>
//                       <th className="border border-gray-300 px-4 py-2">
//                         Bloom Level
//                       </th>
//                       <th className="border border-gray-300 px-4 py-2">
//                         Graduate Attributes
//                       </th>
//                       <th className="border border-gray-300 px-4 py-2">
//                         Actions
//                       </th>
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {clos.labClos.length === 0 ? (
//                       <tr>
//                         <td
//                           colSpan="5"
//                           className="border border-gray-300 px-4 py-2 text-center text-gray-500"
//                         >
//                           No CLOs found
//                         </td>
//                       </tr>
//                     ) : (
//                       clos.labClos.map((clo) => (
//                         <tr key={clo.cloId}>
//                           <td className="border border-gray-300 px-4 py-2">
//                             {clo.cloId}
//                           </td>
//                           <td className="border border-gray-300 px-4 py-2">
//                             {clo.description}
//                           </td>
//                           <td className="border border-gray-300 px-4 py-2">
//                             {clo.bloom}
//                           </td>
//                           <td className="border border-gray-300 px-4 py-2">
//                             {clo.graduateAttributes.join(", ")}
//                           </td>
//                           <td className="border border-gray-300 px-4 py-2 flex gap-2">
//                             <button
//                               onClick={() => openEditModal(clo, "lab")}
//                               className="text-blue-500"
//                             >
//                               <Edit size={16} />
//                             </button>
//                             <button
//                               onClick={() =>
//                                 openDeleteModal(clo.cloId, "lab")
//                               }
//                               className="text-red-500"
//                             >
//                               <Trash2 size={16} />
//                             </button>
//                           </td>
//                         </tr>
//                       ))
//                     )}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           )}
//         </div>
//       )}

//       {/* Unified CLO Modal */}
//       <Modal
//         key={modalMode + (editingClo ? editingClo.cloId : 'new')}
//         isOpen={modalOpen}
//         onClose={() => { setModalOpen(false); resetForm(); }}
//         disableAutoFocus={modalMode === 'edit'}
//       >
//         <form onSubmit={handleSubmit} className="space-y-4">
//           <h2 className="text-lg font-bold">{modalMode === 'add' ? 'Add CLO' : 'Edit CLO'}</h2>

//           <div>
//             <label className="block text-sm font-medium">CLO ID</label>
//             <input
//               type="text"
//               value={formData.cloId}
//               onChange={(e) =>
//                 setFormData((prev) => ({ ...prev, cloId: e.target.value.toUpperCase() }))
//               }
//               className="w-full p-2 border rounded"
//               required
//               pattern="CLO-\d+"
//               title="Format: CLO-1, CLO-2, etc."
//             />
//             {errors.cloId && <p className="text-red-500 text-sm">{errors.cloId}</p>}
//           </div>

//           {modalMode === 'add' && (
//             <div>
//               <label className="block text-sm font-medium">Type</label>
//               <select
//                 value={formData.type}
//                 onChange={(e) =>
//                   setFormData((prev) => ({ ...prev, type: e.target.value }))
//                 }
//                 className="w-full p-2 border rounded"
//                 required
//               >
//                 {typeOptions.map((option) => (
//                   <option key={option} value={option}>
//                     {option.charAt(0).toUpperCase() + option.slice(1)}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           )}

//           <div>
//             <label className="block text-sm font-medium">Description</label>
//             <textarea
//               ref={descriptionRef}
//               value={formData.description}
//               onChange={(e) =>
//                 setFormData((prev) => ({ ...prev, description: e.target.value }))
//               }
//               className="w-full p-2 border rounded"
//               required
//             />
//             {errors.description && <p className="text-red-500 text-sm">{errors.description}</p>}
//           </div>

//           <div>
//             <label className="block text-sm font-medium">Bloom Level</label>
//             <select
//               value={formData.bloom}
//               onChange={(e) =>
//                 setFormData((prev) => ({ ...prev, bloom: e.target.value }))
//               }
//               className="w-full p-2 border rounded"
//               required
//             >
//               <option value="">Select</option>
//               {bloomLevels.map((level) => (
//                 <option key={level} value={level}>
//                   {level}
//                 </option>
//               ))}
//             </select>
//             {errors.bloom && <p className="text-red-500 text-sm">{errors.bloom}</p>}
//           </div>

//           <div>
//             <label className="block text-sm font-medium mb-2">
//               Graduate Attributes
//             </label>
//             {gas.length === 0 ? (
//               <p className="text-red-500">No graduate attributes found</p>
//             ) : (
//               <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded p-2">
//                 {gas.map((ga) => {
//                   const value = `GA-${ga.gaId}`;
//                   return (
//                     <label key={ga._id} className="flex items-center space-x-2">
//                       <input
//                         type="checkbox"
//                         value={value}
//                         checked={formData.graduateAttributes.includes(value)}
//                         onChange={handleCheckboxChange}
//                         className="mr-2"
//                       />
//                       <span className="text-sm">{ga.gaId} - {ga.graduateAttribute}</span>
//                     </label>
//                   );
//                 })}
//               </div>
//             )}
//             {errors.graduateAttributes && <p className="text-red-500 text-sm">{errors.graduateAttributes}</p>}
//           </div>

//           <div className="flex justify-end gap-2">
//             <button
//               type="submit"
//               className={`px-4 py-2 rounded text-white ${modalMode === 'add' ? 'bg-blue-500' : 'bg-green-500'
//                 }`}
//             >
//               {modalMode === 'add' ? 'Create' : 'Update'}
//             </button>
//             <button
//               type="button"
//               onClick={() => { setModalOpen(false); resetForm(); }}
//               className="bg-gray-500 text-white px-4 py-2 rounded"
//             >
//               Cancel
//             </button>
//           </div>
//         </form>
//       </Modal>

//       {/* Delete Confirmation */}
//       <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
//         <div className="p-4">
//           <p>Are you sure you want to delete this CLO?</p>
//           <div className="flex justify-end gap-2 mt-4">
//             <button
//               onClick={() => {
//                 handleDelete(deletingClo.cloId, deletingClo.type);
//                 setDeleteModalOpen(false);
//               }}
//               className="bg-red-500 text-white px-4 py-2 rounded"
//             >
//               Delete
//             </button>
//             <button
//               onClick={() => setDeleteModalOpen(false)}
//               className="bg-gray-500 text-white px-4 py-2 rounded"
//             >
//               Cancel
//             </button>
//           </div>
//         </div>
//       </Modal>

//       {toast && <Toast message={toast.message} type={toast.type} />}
//     </div>
//   );
// }

import { useState, useEffect, useRef, useMemo } from "react";
import { getCourses } from "../../../api/coursesApi";
import { getClos, createClo, updateClo, deleteClo } from "../../../api/cloApi";
import {
  fetchDepartments as fetchDepartmentsApi,
  fetchGraduateAttributes,
} from "../../../api/graduateAttributesApi";
import Modal from "../../../components/Modal";
import Toast from "../../../components/Toast";
import { Plus, Edit, Trash2 } from "lucide-react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function bloomBadgeClass(bloom) {
  const map = {
    Remembering: "bg-blue-100 text-blue-700 border-blue-200",
    Understanding: "bg-green-100 text-green-700 border-green-200",
    Applying: "bg-indigo-100 text-indigo-700 border-indigo-200",
    Analyzing: "bg-yellow-100 text-yellow-700 border-yellow-200",
    Evaluating: "bg-orange-100 text-orange-700 border-orange-200",
    Creating: "bg-purple-100 text-purple-700 border-purple-200",
  };
  return map[bloom] || "bg-gray-100 text-gray-700 border-gray-200";
}

// Optional mapping to show C2/C3/C4/C6 prefix like your mockup
function bloomLabel(bloom) {
  const map = {
    Remembering: "C1 - Remember",
    Understanding: "C2 - Understand",
    Applying: "C3 - Apply",
    Analyzing: "C4 - Analyze",
    Evaluating: "C5 - Evaluate",
    Creating: "C6 - Create",
  };
  return map[bloom] || bloom;
}

export default function CLOManagement() {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [courseDetails, setCourseDetails] = useState(null);

  const [clos, setClos] = useState({ theoryClos: [], labClos: [] });
  const [gas, setGas] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // add | edit

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingClo, setEditingClo] = useState(null);
  const [deletingClo, setDeletingClo] = useState(null);

  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    type: "theory",
    cloId: "",
    description: "",
    bloom: "",
    graduateAttributes: [],
  });

  const descriptionRef = useRef(null);

  const bloomLevels = [
    "Remembering",
    "Understanding",
    "Applying",
    "Analyzing",
    "Evaluating",
    "Creating",
  ];

  const typeOptions = useMemo(() => {
    return courseDetails?.courseType === "Lab" ? ["theory", "lab"] : ["theory"];
  }, [courseDetails]);

  const canShowCloSection = Boolean(selectedDepartment && selectedCourse);
  const canAddClo = canShowCloSection && gas.length > 0;

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };
  useEffect(() => {
    fetchCourses();
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (selectedDepartment) fetchGAs();
  }, [selectedDepartment]);

  useEffect(() => {
    if (selectedCourse) {
      const course = courses.find((c) => c._id === selectedCourse);
      setCourseDetails(course);
      fetchClos(selectedCourse);
    } else {
      setCourseDetails(null);
    }
  }, [selectedCourse, courses]);

  useEffect(() => {
    if (modalOpen && modalMode === "edit") {
      setTimeout(() => {
        if (descriptionRef.current) descriptionRef.current.focus();
      }, 100);
    }
  }, [modalOpen, modalMode]);

  useEffect(() => {
    if (modalOpen && modalMode === "edit" && gas.length > 0 && editingClo) {
      const normalized = editingClo.graduateAttributes.map((ga) => {
        if (typeof ga === "object" && ga.gaId) return `GA-${ga.gaId}`;
        if (typeof ga === "number") return `GA-${ga}`;
        if (typeof ga === "string") return ga.startsWith("GA-") ? ga : `GA-${ga}`;
        return ga;
      });
      setFormData((prev) => ({ ...prev, graduateAttributes: normalized }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gas]);

  const fetchCourses = async () => {
    try {
      const res = await getCourses();
      if (res.ok) setCourses(res.data);
    } catch {
      showToast("Failed to load courses", "error");
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await fetchDepartmentsApi();
      setDepartments((res.data || []).map((dept) => dept.trim()));
    } catch {
      showToast("Failed to load departments", "error");
    }
  };

  const fetchGAs = async () => {
    try {
      const res = await fetchGraduateAttributes(selectedDepartment);
      setGas(res.data || []);
    } catch {
      showToast("Failed to load graduate attributes", "error");
      setGas([]);
    }
  };

  const fetchClos = async (courseId) => {
    setLoading(true);
    try {
      const res = await getClos(courseId);
      if (res.ok) {
        const sortedClos = {
          theoryClos: res.data.theoryClos.sort(
            (a, b) =>
              parseInt(a.cloId.split("-")[1]) - parseInt(b.cloId.split("-")[1])
          ),
          labClos: res.data.labClos.sort(
            (a, b) =>
              parseInt(a.cloId.split("-")[1]) - parseInt(b.cloId.split("-")[1])
          ),
        };
        setClos(sortedClos);
      }
    } catch {
      showToast("Failed to load CLOs", "error");
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.cloId) {
      newErrors.cloId = "CLO ID is required";
    } else if (!/^CLO-\d+$/.test(formData.cloId)) {
      newErrors.cloId = "CLO ID must be in format CLO-1, CLO-2, etc.";
    } else {
      const allClos = [...clos.theoryClos, ...clos.labClos];
      const isDuplicate = allClos.some(
        (clo) =>
          clo.cloId === formData.cloId &&
          (!editingClo || clo.cloId !== editingClo.cloId)
      );
      if (isDuplicate) newErrors.cloId = "CLO ID must be unique within the course";
    }

    if (!formData.description.trim()) newErrors.description = "Description is required";
    if (!formData.bloom) newErrors.bloom = "Bloom level is required";
    if (formData.graduateAttributes.length === 0) {
      newErrors.graduateAttributes = "At least one graduate attribute must be selected";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;
    if (!validateForm()) return;

    const data = { ...formData, department: selectedDepartment };

    try {
      let res;
      if (editingClo) {
        res = await updateClo(selectedCourse, editingClo.cloId, data);
      } else {
        res = await createClo(selectedCourse, data);
      }

      if (res.ok) {
        showToast(`CLO ${editingClo ? "updated" : "created"} successfully`, "success");
        setModalOpen(false);
        resetForm();
        fetchClos(selectedCourse);
      } else {
        showToast(res.message, "error");
      }
    } catch {
      showToast("Operation failed", "error");
    }
  };

  const handleDelete = async (cloId, type) => {
    try {
      const res = await deleteClo(selectedCourse, cloId, type);
      if (res.ok) {
        showToast("CLO deleted successfully", "success");
        fetchClos(selectedCourse);
      } else {
        showToast(res.message, "error");
      }
    } catch {
      showToast("Delete failed", "error");
    }
  };

  const resetForm = () => {
    setFormData({
      type: "theory",
      cloId: "",
      description: "",
      bloom: "",
      graduateAttributes: [],
    });
    setEditingClo(null);
    setModalMode("add");
    setErrors({});
  };

  const handleCheckboxChange = (e) => {
    const { checked, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      graduateAttributes: checked
        ? [...prev.graduateAttributes, value]
        : prev.graduateAttributes.filter((id) => id !== value),
    }));
  };

  const openEditModal = async (clo, type) => {
    if (gas.length === 0) {
      showToast("Graduate Attributes not loaded yet", "error");
      return;
    }

    try {
      const res = await getClos(selectedCourse);
      if (!res.ok) {
        showToast("Failed to load CLO data", "error");
        return;
      }

      const currentClo =
        res.data.theoryClos.find((c) => c.cloId === clo.cloId) ||
        res.data.labClos.find((c) => c.cloId === clo.cloId);

      if (!currentClo) {
        showToast("CLO not found", "error");
        return;
      }

      const normalizedGAs = currentClo.graduateAttributes
        .map((ga) => {
          if (typeof ga === "number") return `GA-${ga}`;
          if (typeof ga === "object" && ga.gaId) return `GA-${ga.gaId}`;
          if (typeof ga === "string") {
            if (ga.startsWith("GA-")) return ga;
            const found = gas.find((g) => g.graduateAttribute === ga);
            return found ? `GA-${found.gaId}` : ga;
          }
          return ga;
        })
        .filter(Boolean);

      setEditingClo({ ...currentClo, type });
      setFormData({ ...currentClo, type, graduateAttributes: normalizedGAs });
      setModalMode("edit");
      setModalOpen(true);

      setTimeout(() => {
        setFormData((prev) => ({ ...prev }));
      }, 100);

      setTimeout(() => {
        setFormData((prev) => {
          const validated = prev.graduateAttributes.filter((gaId) =>
            gas.some((g) => `GA-${g.gaId}` === gaId)
          );
          return { ...prev, graduateAttributes: validated };
        });
      }, 200);

      const sortedClos = {
        theoryClos: res.data.theoryClos.sort(
          (a, b) =>
            parseInt(a.cloId.split("-")[1]) - parseInt(b.cloId.split("-")[1])
        ),
        labClos: res.data.labClos.sort(
          (a, b) =>
            parseInt(a.cloId.split("-")[1]) - parseInt(b.cloId.split("-")[1])
        ),
      };
      setClos(sortedClos);
    } catch {
      showToast("Failed to load CLO data", "error");
    }
  };

  const openAddModal = () => {
    setFormData((prev) => ({ ...prev, type: "theory" }));
    setModalMode("add");
    setModalOpen(true);
  };

  const openDeleteModal = (cloId, type) => {
    setDeletingClo({ cloId, type });
    setDeleteModalOpen(true);
  };
  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">CLO Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage Course Learning Outcomes for your academic programs.
        </p>
      </div>

      {/* Selectors Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Department */}
        <div>
          <label className="block text-sm font-medium text-gray-800 mb-2">
            Select Department
          </label>
          <div className="relative">
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value.trim())}
              className="w-full h-11 px-4 border border-gray-200 rounded-xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Choose a department...</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Course */}
        <div>
          <label className="block text-sm font-medium text-gray-800 mb-2">
            Select Course
          </label>
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="w-full h-11 px-4 border border-gray-200 rounded-xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="">Choose a course...</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.code} - {course.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Course Summary Card */}
      {courseDetails && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {courseDetails.code} - {courseDetails.title}
              </h2>

            </div>

            <div className="grid grid-cols-3 gap-6 text-center md:text-right">
              <div className="md:text-center">
                <p className="text-[11px] tracking-wider text-gray-500">
                  TOTAL CREDIT HOURS
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {courseDetails.totalCreditHours}
                </p>
              </div>
              <div className="md:text-center">
                <p className="text-[11px] tracking-wider text-gray-500">THEORY</p>
                <p className="text-2xl font-bold text-gray-900">
                  {courseDetails.theoryCreditHours}
                </p>
              </div>
              <div className="md:text-center">
                <p className="text-[11px] tracking-wider text-gray-500">LAB</p>
                <p className="text-2xl font-bold text-gray-900">
                  {courseDetails.courseType === "Lab" ? courseDetails.labCreditHours : 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLO Section Header + Add */}
      {canShowCloSection && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Course Learning Outcomes (CLOs)
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Define what students are expected to learn.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {gas.length === 0 && (
                <p className="text-sm text-red-500">
                  No graduate attributes found for this department.
                </p>
              )}

              <button
                onClick={openAddModal}
                disabled={!canAddClo}
                title={
                  !canAddClo
                    ? "Cannot add CLOs without graduate attributes"
                    : ""
                }
                className={cn(
                  "h-11 px-4 rounded-xl flex items-center gap-2 font-medium shadow-sm transition",
                  canAddClo
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                )}
              >
                <Plus size={16} />
                Add CLO
              </button>
            </div>
          </div>

          {/* Loading */}
          {loading && <p className="mt-4 text-sm text-gray-500">Loading CLOs...</p>}

          {/* Tables */}
          {!loading && selectedCourse && (
            <div className="mt-6 space-y-8">
              {/* Theory CLOs */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-gray-900">
                    Theory CLOs
                  </h4>
                </div>

                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">CLO ID</th>
                        <th className="px-4 py-3 text-left font-medium">DESCRIPTION</th>
                        <th className="px-4 py-3 text-left font-medium">BLOOM LEVEL</th>
                        <th className="px-4 py-3 text-left font-medium">
                          GRADUATE ATTRIBUTES
                        </th>
                        <th className="px-4 py-3 text-right font-medium">ACTIONS</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100 bg-white">
                      {clos.theoryClos.length === 0 ? (
                        <tr>
                          <td
                            colSpan="5"
                            className="px-4 py-8 text-center text-gray-500"
                          >
                            No CLOs found
                          </td>
                        </tr>
                      ) : (
                        clos.theoryClos.map((clo) => (
                          <tr key={clo.cloId} className="hover:bg-gray-50/60">
                            <td className="px-4 py-4 font-medium text-gray-900 whitespace-nowrap">
                              {clo.cloId}
                            </td>
                            <td className="px-4 py-4 text-gray-700">
                              {clo.description}
                            </td>
                            <td className="px-4 py-4">
                              <span
                                className={cn(
                                  "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border",
                                  bloomBadgeClass(clo.bloom)
                                )}
                              >
                                {bloomLabel(clo.bloom)}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-gray-700">
                              {clo.graduateAttributes.join(", ")}
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openEditModal(clo, "theory")}
                                  className="h-9 w-9 rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-blue-600"
                                  title="Edit"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  onClick={() => openDeleteModal(clo.cloId, "theory")}
                                  className="h-9 w-9 rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-red-600"
                                  title="Delete"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lab CLOs */}
              {courseDetails?.courseType === "Lab" && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-gray-900">
                      Lab CLOs
                    </h4>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium">CLO ID</th>
                          <th className="px-4 py-3 text-left font-medium">DESCRIPTION</th>
                          <th className="px-4 py-3 text-left font-medium">BLOOM LEVEL</th>
                          <th className="px-4 py-3 text-left font-medium">
                            GRADUATE ATTRIBUTES
                          </th>
                          <th className="px-4 py-3 text-right font-medium">ACTIONS</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100 bg-white">
                        {clos.labClos.length === 0 ? (
                          <tr>
                            <td
                              colSpan="5"
                              className="px-4 py-8 text-center text-gray-500"
                            >
                              No CLOs found
                            </td>
                          </tr>
                        ) : (
                          clos.labClos.map((clo) => (
                            <tr key={clo.cloId} className="hover:bg-gray-50/60">
                              <td className="px-4 py-4 font-medium text-gray-900 whitespace-nowrap">
                                {clo.cloId}
                              </td>
                              <td className="px-4 py-4 text-gray-700">
                                {clo.description}
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={cn(
                                    "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border",
                                    bloomBadgeClass(clo.bloom)
                                  )}
                                >
                                  {bloomLabel(clo.bloom)}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-gray-700">
                                {clo.graduateAttributes.join(", ")}
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => openEditModal(clo, "lab")}
                                    className="h-9 w-9 rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-blue-600"
                                    title="Edit"
                                  >
                                    <Edit size={16} />
                                  </button>
                                  <button
                                    onClick={() => openDeleteModal(clo.cloId, "lab")}
                                    className="h-9 w-9 rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-red-600"
                                    title="Delete"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {/* Unified CLO Modal */}
      <Modal
        key={modalMode + (editingClo ? editingClo.cloId : "new")}
        isOpen={modalOpen}
        onClose={closeModal}
        disableAutoFocus={modalMode === "edit"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {modalMode === "add" ? "Add CLO" : "Edit CLO"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Fill the details below to {modalMode === "add" ? "create" : "update"} a CLO.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-800">CLO ID</label>
            <input
              type="text"
              value={formData.cloId}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, cloId: e.target.value.toUpperCase() }))
              }
              className={cn(
                "w-full h-11 px-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-200",
                errors.cloId ? "border-red-300" : "border-gray-200"
              )}
              required
              pattern="CLO-\d+"
              title="Format: CLO-1, CLO-2, etc."
            />
            {errors.cloId && <p className="text-red-500 text-sm mt-1">{errors.cloId}</p>}
          </div>

          {modalMode === "add" && (
            <div>
              <label className="block text-sm font-medium text-gray-800">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
                className="w-full h-11 px-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-200"
                required
              >
                {typeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-800">Description</label>
            <textarea
              ref={descriptionRef}
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              className={cn(
                "w-full min-h-[90px] px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-200",
                errors.description ? "border-red-300" : "border-gray-200"
              )}
              required
            />
            {errors.description && (
              <p className="text-red-500 text-sm mt-1">{errors.description}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-800">Bloom Level</label>
            <select
              value={formData.bloom}
              onChange={(e) => setFormData((prev) => ({ ...prev, bloom: e.target.value }))}
              className={cn(
                "w-full h-11 px-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-200",
                errors.bloom ? "border-red-300" : "border-gray-200"
              )}
              required
            >
              <option value="">Select</option>
              {bloomLevels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
            {errors.bloom && <p className="text-red-500 text-sm mt-1">{errors.bloom}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-800 mb-2">
              Graduate Attributes
            </label>

            {gas.length === 0 ? (
              <p className="text-red-500 text-sm">No graduate attributes found</p>
            ) : (
              <div className={cn(
                "grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto border rounded-xl p-3",
                errors.graduateAttributes ? "border-red-300" : "border-gray-200"
              )}>
                {gas.map((ga) => {
                  const value = `GA-${ga.gaId}`;
                  return (
                    <label key={ga._id} className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        value={value}
                        checked={formData.graduateAttributes.includes(value)}
                        onChange={handleCheckboxChange}
                        className="h-4 w-4"
                      />
                      <span>
                        <span className="font-medium">GA-{ga.gaId}</span>{" "}
                        <span className="text-gray-500">({ga.graduateAttribute})</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {errors.graduateAttributes && (
              <p className="text-red-500 text-sm mt-1">{errors.graduateAttributes}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="h-11 px-4 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              className={cn(
                "h-11 px-4 rounded-xl text-white font-medium shadow-sm",
                modalMode === "add" ? "bg-blue-600 hover:bg-blue-700" : "bg-green-600 hover:bg-green-700"
              )}
            >
              {modalMode === "add" ? "Create" : "Update"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <div className="p-2">
          <h3 className="text-lg font-semibold text-gray-900">Delete CLO</h3>
          <p className="text-sm text-gray-600 mt-1">
            Are you sure you want to delete this CLO? This action cannot be undone.
          </p>

          <div className="flex justify-end gap-2 mt-5">
            <button
              onClick={() => setDeleteModalOpen(false)}
              className="h-11 px-4 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              onClick={() => {
                handleDelete(deletingClo.cloId, deletingClo.type);
                setDeleteModalOpen(false);
              }}
              className="h-11 px-4 rounded-xl bg-red-600 text-white hover:bg-red-700 font-medium"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}

