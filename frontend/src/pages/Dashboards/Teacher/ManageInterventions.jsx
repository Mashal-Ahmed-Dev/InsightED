// // frontend/src/pages/Dashboards/Teacher/ManageInterventions.jsx
// import { useEffect, useMemo, useState } from "react";
// import axios from "axios";

// function riskBadgeClasses(riskLevel) {
//   switch (riskLevel) {
//     case "high":
//     case "critical":
//       return "bg-red-100 text-red-800 border border-red-200";
//     case "medium":
//       return "bg-yellow-100 text-yellow-800 border border-yellow-200";
//     case "low":
//       return "bg-green-100 text-green-800 border border-green-200";
//     default:
//       return "bg-gray-100 text-gray-700 border border-gray-200";
//   }
// }

// export default function ManageInterventions() {
//   // ---------- STATE ----------
//   const [courses, setCourses] = useState([]);
//   const [loadingCourses, setLoadingCourses] = useState(false);

//   const [selectedCourseId, setSelectedCourseId] = useState("");
//   const [selectedPart, setSelectedPart] = useState(""); // Theory | Lab
//   const [selectedCloCode, setSelectedCloCode] = useState("");

//   const [courseClos, setCourseClos] = useState(null);
//   const [loadingClos, setLoadingClos] = useState(false);

//   const [rows, setRows] = useState([]); // students + predictions + interventions
//   const [loadingRows, setLoadingRows] = useState(false);

//   const [error, setError] = useState("");

//   // ⚠️ Modal state
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [modalStudent, setModalStudent] = useState(null);
//   const [modalText, setModalText] = useState("");
//   const [modalSaving, setModalSaving] = useState(false);

//   // ---------- DERIVED ----------
//   const selectedCourse = useMemo(
//     () => courses.find((c) => c._id === selectedCourseId) || null,
//     [courses, selectedCourseId]
//   );

//   const availableTypes = useMemo(() => {
//     if (!selectedCourse) return [];
//     if (selectedCourse.courseType === "Theory") return ["Theory"];
//     if (selectedCourse.courseType === "Lab") return ["Lab", "Theory"];
//     return [];
//   }, [selectedCourse]);

//   const availableClos = useMemo(() => {
//     if (!courseClos || !selectedPart) return [];
//     if (selectedPart === "Theory") return courseClos.theoryClos || [];
//     if (selectedPart === "Lab") return courseClos.labClos || [];
//     return [];
//   }, [courseClos, selectedPart]);

//   // ---------- EFFECTS ----------

//   // Load teacher courses
//   useEffect(() => {
//     const fetchCourses = async () => {
//       setLoadingCourses(true);
//       setError("");
//       try {
//         const res = await axios.get("/api/teachers/me/courses", {
//           params: { category: "All" },
//         });
//         setCourses(res.data.data || []);
//       } catch (err) {
//         console.error("Failed to load teacher courses (interventions)", err);
//         setError("Failed to load courses.");
//       } finally {
//         setLoadingCourses(false);
//       }
//     };

//     fetchCourses();
//   }, []);

//   // When course changes → reset and load CLOs
//   useEffect(() => {
//     setCourseClos(null);
//     setSelectedPart("");
//     setSelectedCloCode("");
//     setRows([]);

//     if (!selectedCourseId) return;

//     const loadClos = async () => {
//       setLoadingClos(true);
//       setError("");
//       try {
//         const res = await axios.get(`/api/courses/${selectedCourseId}/clos`);
//         setCourseClos(res.data.data || { theoryClos: [], labClos: [] });

//         if (selectedCourse?.courseType === "Theory") {
//           setSelectedPart("Theory");
//         } else if (selectedCourse?.courseType === "Lab") {
//           setSelectedPart("");
//         }
//       } catch (err) {
//         console.error("Failed to load CLOs for course", err);
//         setError("Failed to load CLOs for this course.");
//       } finally {
//         setLoadingClos(false);
//       }
//     };

//     loadClos();
//   }, [selectedCourseId, selectedCourse]);

//   // Load interventions when course + part + clo are selected
//   useEffect(() => {
//     const loadRows = async () => {
//       if (!selectedCourseId || !selectedPart || !selectedCloCode) {
//         setRows([]);
//         return;
//       }

//       setLoadingRows(true);
//       setError("");
//       try {
//         const res = await axios.get(
//           `/api/teachers/courses/${selectedCourseId}/interventions`,
//           {
//             params: {
//               part: selectedPart,
//               cloCode: selectedCloCode,
//             },
//           }
//         );

//         setRows(res.data.data || []);
//       } catch (err) {
//         console.error("Failed to load interventions", err);
//         setError("Failed to load interventions for this CLO.");
//       } finally {
//         setLoadingRows(false);
//       }
//     };

//     loadRows();
//   }, [selectedCourseId, selectedPart, selectedCloCode]);

//   const refreshRows = async () => {
//     if (!selectedCourseId || !selectedPart || !selectedCloCode) return;
//     try {
//       const res = await axios.get(
//         `/api/teachers/courses/${selectedCourseId}/interventions`,
//         {
//           params: { part: selectedPart, cloCode: selectedCloCode },
//         }
//       );
//       setRows(res.data.data || []);
//     } catch (err) {
//       console.error("Failed to refresh interventions", err);
//     }
//   };

//   // ---------- HANDLERS ----------

//   const handleSelectCourse = (id) => {
//     setSelectedCourseId(id || "");
//   };

//   const handleSelectPart = (value) => {
//     setSelectedPart(value || "");
//     setSelectedCloCode("");
//     setRows([]);
//   };

//   const handleSelectClo = (value) => {
//     setSelectedCloCode(value || "");
//   };

//   // Open modal
//   const handleOpenAddModal = (row) => {
//     setModalStudent(row);
//     setModalText("");
//     setIsModalOpen(true);
//   };

//   const handleCloseModal = () => {
//     if (modalSaving) return;
//     setIsModalOpen(false);
//     setModalStudent(null);
//     setModalText("");
//   };

//   const handleSubmitModal = async (e) => {
//     e.preventDefault();
//     if (!modalStudent || !modalText.trim()) return;
//     if (!selectedCourseId || !selectedPart || !selectedCloCode) return;

//     try {
//       setModalSaving(true);
//       await axios.post(
//         `/api/teachers/courses/${selectedCourseId}/students/${modalStudent.studentUserId}/clos/${selectedCloCode}/teacher-interventions`,
//         {
//           text: modalText.trim(),
//           part: selectedPart,
//         }
//       );
//       await refreshRows();
//       handleCloseModal();
//     } catch (err) {
//       console.error("Failed to add teacher intervention", err);
//       window.alert("Failed to add intervention. Please try again.");
//       setModalSaving(false);
//     }
//   };

//   const handleDeleteTeacherIntervention = async (row, index) => {
//     if (!selectedCourseId || !selectedPart || !selectedCloCode) return;

//     try {
//       await axios.delete(
//         `/api/teachers/courses/${selectedCourseId}/students/${row.studentUserId}/clos/${selectedCloCode}/teacher-interventions/${index}`,
//         {
//           params: { part: selectedPart },
//         }
//       );
//       await refreshRows();
//     } catch (err) {
//       console.error("Failed to delete teacher intervention", err);
//       window.alert("Failed to delete intervention. Please try again.");
//     }
//   };

//   // ---------- RENDER ----------

//   return (
//     <>
//       <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
//         {/* Header */}
//         <div className="flex flex-col gap-1">
//           <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
//             Manage Interventions
//           </h1>
//           <p className="text-sm text-slate-600">
//             Select a course, course type, and CLO to review predicted risk,
//             suggested interventions from the ML model, and assign your own
//             interventions to students.
//           </p>
//         </div>

//         {/* Filters card */}
//         <div className="rounded-xl border border-slate-200 bg-white shadow-sm px-4 py-4 md:px-6 md:py-5 space-y-4">
//           <div className="grid gap-4 md:grid-cols-3">
//             {/* Course */}
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
//                 Course
//               </label>
//               <select
//                 value={selectedCourseId}
//                 onChange={(e) => handleSelectCourse(e.target.value)}
//                 className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
//               >
//                 <option value="">Select a course</option>
//                 {courses.map((c) => (
//                   <option key={c._id} value={c._id}>
//                     {c.code} — {c.title} ({c.courseType})
//                   </option>
//                 ))}
//               </select>
//             </div>

//             {/* Course type */}
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
//                 Course Type
//               </label>
//               <select
//                 value={selectedPart}
//                 onChange={(e) => handleSelectPart(e.target.value)}
//                 disabled={!selectedCourse || availableTypes.length === 0}
//                 className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
//               >
//                 <option value="">Select type</option>
//                 {availableTypes.map((t) => (
//                   <option key={t} value={t}>
//                     {t}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             {/* CLO */}
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
//                 CLO
//               </label>
//               <select
//                 value={selectedCloCode}
//                 onChange={(e) => handleSelectClo(e.target.value)}
//                 disabled={!selectedPart || loadingClos || !availableClos.length}
//                 className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
//               >
//                 <option value="">
//                   {loadingClos
//                     ? "Loading CLOs..."
//                     : availableClos.length
//                     ? "Select CLO"
//                     : "No CLOs defined"}
//                 </option>
//                 {availableClos.map((clo) => (
//                   <option key={clo.cloId} value={clo.cloId}>
//                     {clo.cloId} — {clo.description}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           </div>

//           {(loadingCourses || loadingClos || loadingRows) && (
//             <p className="text-xs text-slate-500">
//               Loading data, please wait…
//             </p>
//           )}
//           {error && (
//             <p className="text-xs text-red-600">
//               {error}
//             </p>
//           )}
//         </div>

//         {/* Table */}
//         {selectedCourseId && selectedPart && selectedCloCode ? (
//           <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
//             <div className="flex items-center justify-between px-4 py-3 md:px-6 border-b border-slate-100">
//               <div>
//                 <h2 className="text-sm font-semibold text-slate-900">
//                   Students for {selectedCloCode} ({selectedPart})
//                 </h2>
//                 <p className="text-xs text-slate-500">
//                   Course: {selectedCourse?.code} {selectedCourse?.title}
//                 </p>
//               </div>
//               <button
//                 onClick={refreshRows}
//                 className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
//               >
//                 Refresh
//               </button>
//             </div>

//             <div className="overflow-x-auto">
//               <table className="min-w-full divide-y divide-slate-200 text-xs">
//                 <thead className="bg-slate-50">
//                   <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-slate-800">
//                     <th className="px-3 py-2">Reg. No.</th>
//                     <th className="px-3 py-2">Name</th>
//                     <th className="px-3 py-2">Attained CLO</th>
//                     <th className="px-3 py-2">Predicted Chance</th>
//                     <th className="px-3 py-2">ML Interventions</th>
//                     <th className="px-3 py-2">Teacher Interventions</th>
//                     <th className="px-3 py-2">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100 bg-white">
//                   {rows.length === 0 && !loadingRows ? (
//                     <tr>
//                       <td
//                         colSpan={7}
//                         className="px-3 py-4 text-center text-[11px] text-slate-500"
//                       >
//                         No students or interventions found for this selection.
//                       </td>
//                     </tr>
//                   ) : (
//                     rows.map((row) => {
//                       const ml = row.mlPrediction;
//                       const hasPred =
//                         ml &&
//                         typeof ml.probability === "number" &&
//                         !Number.isNaN(ml.probability);
//                       const probPct = hasPred
//                         ? Math.round((ml.probability || 0) * 100)
//                         : null;

//                       return (
//                         <tr key={row.studentUserId}>
//                           {/* ✅ Only registration number */}
//                           <td className="px-3 py-3 align-top">
//                             <div className="font-semibold text-slate-900">
//                               {row.registrationNumber || "—"}
//                             </div>
//                           </td>

//                           <td className="px-3 py-3 align-top">
//                             <div className="text-sm text-slate-900">
//                               {row.name || "—"}
//                             </div>
//                           </td>

//                           <td className="px-3 py-3 align-top">
//                             {typeof row.cloScore === "number" ? (
//                               <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-800">
//                                 {row.cloScore.toFixed(2)}%
//                               </span>
//                             ) : (
//                               <span className="text-[11px] text-slate-400">
//                                 No score yet
//                               </span>
//                             )}
//                           </td>

//                           <td className="px-3 py-3 align-top">
//                             {hasPred ? (
//                               <div className="space-y-1">
//                                 <div className="text-sm font-semibold text-slate-900">
//                                   {probPct}% chance
//                                 </div>
//                                 <span
//                                   className={
//                                     "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium " +
//                                     riskBadgeClasses(ml.riskLevel)
//                                   }
//                                 >
//                                   {ml.riskLevel
//                                     ? ml.riskLevel.toUpperCase()
//                                     : "UNKNOWN"}
//                                 </span>
//                               </div>
//                             ) : (
//                               <span className="text-[11px] text-slate-400">
//                                 No prediction
//                               </span>
//                             )}
//                           </td>

//                           <td className="px-3 py-3 align-top">
//                             {row.mlInterventions &&
//                             row.mlInterventions.length > 0 ? (
//                               <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
//                                 {row.mlInterventions.map((iv, idx) => (
//                                   <li key={idx}>
//                                     <span className="font-semibold">
//                                       {iv.issueTag}:{" "}
//                                     </span>
//                                     {iv.actions?.join("; ")}
//                                   </li>
//                                 ))}
//                               </ul>
//                             ) : (
//                               <span className="text-[11px] text-slate-400">
//                                 No ML suggestions
//                               </span>
//                             )}
//                           </td>

//                           <td className="px-3 py-3 align-top">
//                             {row.teacherInterventions &&
//                             row.teacherInterventions.length > 0 ? (
//                               <ul className="space-y-1 text-[11px] text-slate-700">
//                                 {row.teacherInterventions.map(
//                                   (txt, idx) => (
//                                     <li
//                                       key={idx}
//                                       className="flex items-center justify-between gap-2"
//                                     >
//                                       <span className="flex-1">
//                                         {txt}
//                                       </span>
//                                       <button
//                                         onClick={() =>
//                                           handleDeleteTeacherIntervention(
//                                             row,
//                                             idx
//                                           )
//                                         }
//                                         className="text-[10px] px-2 py-0.5 rounded border border-red-200 text-red-600 hover:bg-red-50"
//                                       >
//                                         Delete
//                                       </button>
//                                     </li>
//                                   )
//                                 )}
//                               </ul>
//                             ) : (
//                               <span className="text-[11px] text-slate-400">
//                                 None assigned
//                               </span>
//                             )}
//                           </td>

//                           <td className="px-3 py-3 align-top">
//                             <button
//                               onClick={() => handleOpenAddModal(row)}
//                               className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300"
//                             >
//                               Add
//                             </button>
//                           </td>
//                         </tr>
//                       );
//                     })
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         ) : (
//           <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-600">
//             Select a course, course type, and CLO above to see student
//             interventions.
//           </div>
//         )}
//       </div>

//       {/* ---------- ADD INTERVENTION MODAL ---------- */}
//       {isModalOpen && modalStudent && (
//         <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
//           <div className="w-full max-w-md rounded-xl bg-white shadow-lg border border-slate-200">
//             <form onSubmit={handleSubmitModal}>
//               <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
//                 <h3 className="text-sm font-semibold text-slate-900">
//                   Add Intervention
//                 </h3>
//                 <button
//                   type="button"
//                   onClick={handleCloseModal}
//                   className="text-slate-400 hover:text-slate-600 text-lg leading-none"
//                 >
//                   ×
//                 </button>
//               </div>

//               <div className="px-4 py-3 space-y-2">
//                 <p className="text-xs text-slate-600">
//                   <span className="font-semibold">Student:</span>{" "}
//                   {modalStudent.registrationNumber || "—"} —{" "}
//                   {modalStudent.name || "Unnamed"}
//                 </p>
//                 <p className="text-xs text-slate-600">
//                   <span className="font-semibold">CLO:</span>{" "}
//                   {selectedCloCode} ({selectedPart})
//                 </p>

//                 <div className="mt-2">
//                   <label className="block text-xs font-semibold text-slate-700 mb-1">
//                     Intervention details
//                   </label>
//                   <textarea
//                     className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
//                     rows={4}
//                     value={modalText}
//                     onChange={(e) => setModalText(e.target.value)}
//                     placeholder="E.g., Schedule extra lab session, weekly check-ins, meet with advisor..."
//                     disabled={modalSaving}
//                   />
//                 </div>
//               </div>

//               <div className="px-4 py-3 border-t border-slate-200 flex justify-end gap-2">
//                 <button
//                   type="button"
//                   onClick={handleCloseModal}
//                   disabled={modalSaving}
//                   className="rounded-lg px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60"
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   type="submit"
//                   disabled={modalSaving || !modalText.trim()}
//                   className="rounded-lg px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300"
//                 >
//                   {modalSaving ? "Saving..." : "Add Intervention"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }
// frontend/src/pages/Dashboards/Teacher/ManageInterventions.jsx
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

function riskBadgeClasses(riskLevel) {
  switch (riskLevel) {
    case "high":
    case "critical":
      return "bg-red-100 text-red-800 border border-red-200";
    case "medium":
      return "bg-yellow-100 text-yellow-800 border border-yellow-200";
    case "low":
      return "bg-green-100 text-green-800 border border-green-200";
    default:
      return "bg-gray-100 text-gray-700 border border-gray-200";
  }
}

export default function ManageInterventions() {
  // ---------- STATE ----------
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedPart, setSelectedPart] = useState(""); // Theory | Lab
  const [selectedCloCode, setSelectedCloCode] = useState("");

  const [courseClos, setCourseClos] = useState(null);
  const [loadingClos, setLoadingClos] = useState(false);

  const [rows, setRows] = useState([]); // students + predictions + interventions
  const [loadingRows, setLoadingRows] = useState(false);

  const [error, setError] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStudent, setModalStudent] = useState(null);
  const [modalText, setModalText] = useState("");
  const [modalSaving, setModalSaving] = useState(false);

  // ---------- DERIVED ----------
  const selectedCourse = useMemo(
    () => courses.find((c) => c._id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const availableTypes = useMemo(() => {
    if (!selectedCourse) return [];
    if (selectedCourse.courseType === "Theory") return ["Theory"];
    if (selectedCourse.courseType === "Lab") return ["Lab", "Theory"];
    return [];
  }, [selectedCourse]);

  const availableClos = useMemo(() => {
    if (!courseClos || !selectedPart) return [];
    if (selectedPart === "Theory") return courseClos.theoryClos || [];
    if (selectedPart === "Lab") return courseClos.labClos || [];
    return [];
  }, [courseClos, selectedPart]);

  // ---------- EFFECTS ----------

  // Load teacher courses
  useEffect(() => {
    const fetchCourses = async () => {
      setLoadingCourses(true);
      setError("");
      try {
        const res = await axios.get("/api/teachers/me/courses", {
          params: { category: "All" },
        });
        setCourses(res.data.data || []);
      } catch (err) {
        console.error("Failed to load teacher courses (interventions)", err);
        setError("Failed to load courses.");
      } finally {
        setLoadingCourses(false);
      }
    };

    fetchCourses();
  }, []);

  // When course changes → reset and load CLOs
  useEffect(() => {
    setCourseClos(null);
    setSelectedPart("");
    setSelectedCloCode("");
    setRows([]);

    if (!selectedCourseId) return;

    const loadClos = async () => {
      setLoadingClos(true);
      setError("");
      try {
        const res = await axios.get(`/api/courses/${selectedCourseId}/clos`);
        setCourseClos(res.data.data || { theoryClos: [], labClos: [] });

        if (selectedCourse?.courseType === "Theory") {
          setSelectedPart("Theory");
        } else if (selectedCourse?.courseType === "Lab") {
          setSelectedPart("");
        }
      } catch (err) {
        console.error("Failed to load CLOs for course", err);
        setError("Failed to load CLOs for this course.");
      } finally {
        setLoadingClos(false);
      }
    };

    loadClos();
  }, [selectedCourseId, selectedCourse]);

  // Load interventions when course + part + clo are selected
  useEffect(() => {
    const loadRows = async () => {
      if (!selectedCourseId || !selectedPart || !selectedCloCode) {
        setRows([]);
        return;
      }

      setLoadingRows(true);
      setError("");
      try {
        const res = await axios.get(
          `/api/teachers/courses/${selectedCourseId}/interventions`,
          {
            params: {
              part: selectedPart,
              cloCode: selectedCloCode,
            },
          }
        );

        setRows(res.data.data || []);
      } catch (err) {
        console.error("Failed to load interventions", err);
        setError("Failed to load interventions for this CLO.");
      } finally {
        setLoadingRows(false);
      }
    };

    loadRows();
  }, [selectedCourseId, selectedPart, selectedCloCode]);

  const refreshRows = async () => {
    if (!selectedCourseId || !selectedPart || !selectedCloCode) return;
    try {
      const res = await axios.get(
        `/api/teachers/courses/${selectedCourseId}/interventions`,
        {
          params: { part: selectedPart, cloCode: selectedCloCode },
        }
      );
      setRows(res.data.data || []);
    } catch (err) {
      console.error("Failed to refresh interventions", err);
    }
  };

  // ---------- HANDLERS ----------

  const handleSelectCourse = (id) => {
    setSelectedCourseId(id || "");
  };

  const handleSelectPart = (value) => {
    setSelectedPart(value || "");
    setSelectedCloCode("");
    setRows([]);
  };

  const handleSelectClo = (value) => {
    setSelectedCloCode(value || "");
  };

  // Open modal
  const handleOpenAddModal = (row) => {
    setModalSaving(false);          // ensure fresh state
    setModalStudent(row);
    setModalText("");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    // always reset
    setModalSaving(false);
    setIsModalOpen(false);
    setModalStudent(null);
    setModalText("");
  };

  const handleSubmitModal = async (e) => {
    e.preventDefault();
    if (!modalStudent || !modalText.trim()) return;
    if (!selectedCourseId || !selectedPart || !selectedCloCode) return;

    try {
      setModalSaving(true);
      await axios.post(
        `/api/teachers/courses/${selectedCourseId}/students/${modalStudent.studentUserId}/clos/${selectedCloCode}/teacher-interventions`,
        {
          text: modalText.trim(),
          part: selectedPart,
        }
      );
      await refreshRows();
      handleCloseModal();           // also resets modalSaving
    } catch (err) {
      console.error("Failed to add teacher intervention", err);
      window.alert("Failed to add intervention. Please try again.");
      setModalSaving(false);
    }
  };

  const handleDeleteTeacherIntervention = async (row, index) => {
    if (!selectedCourseId || !selectedPart || !selectedCloCode) return;

    try {
      await axios.delete(
        `/api/teachers/courses/${selectedCourseId}/students/${row.studentUserId}/clos/${selectedCloCode}/teacher-interventions/${index}`,
        {
          params: { part: selectedPart },
        }
      );
      await refreshRows();
    } catch (err) {
      console.error("Failed to delete teacher intervention", err);
      window.alert("Failed to delete intervention. Please try again.");
    }
  };

  // ---------- RENDER ----------

  return (
    <>
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
            Manage Interventions
          </h1>
          <p className="text-sm text-slate-600">
            Select a course, course type, and CLO to review predicted risk,
            suggested interventions from the ML model, and assign your own
            interventions to students.
          </p>
        </div>

        {/* Filters card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm px-4 py-4 md:px-6 md:py-5 space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Course */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                Course
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => handleSelectCourse(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">Select a course</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code} — {c.title} ({c.courseType})
                  </option>
                ))}
              </select>
            </div>

            {/* Course type */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                Course Type
              </label>
              <select
                value={selectedPart}
                onChange={(e) => handleSelectPart(e.target.value)}
                disabled={!selectedCourse || availableTypes.length === 0}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">Select type</option>
                {availableTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* CLO */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                CLO
              </label>
              <select
                value={selectedCloCode}
                onChange={(e) => handleSelectClo(e.target.value)}
                disabled={!selectedPart || loadingClos || !availableClos.length}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">
                  {loadingClos
                    ? "Loading CLOs..."
                    : availableClos.length
                    ? "Select CLO"
                    : "No CLOs defined"}
                </option>
                {availableClos.map((clo) => (
                  <option key={clo.cloId} value={clo.cloId}>
                    {clo.cloId} — {clo.description}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(loadingCourses || loadingClos || loadingRows) && (
            <p className="text-xs text-slate-500">
              Loading data, please wait…
            </p>
          )}
          {error && (
            <p className="text-xs text-red-600">
              {error}
            </p>
          )}
        </div>

        {/* Table */}
        {selectedCourseId && selectedPart && selectedCloCode ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 md:px-6 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Students for {selectedCloCode} ({selectedPart})
                </h2>
                <p className="text-xs text-slate-500">
                  Course: {selectedCourse?.code} {selectedCourse?.title}
                </p>
              </div>
              <button
                onClick={refreshRows}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-slate-800">
                    <th className="px-3 py-2">Reg. No.</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Attained CLO</th>
                    <th className="px-3 py-2">Predicted Chance</th>
                    <th className="px-3 py-2">ML Interventions</th>
                    <th className="px-3 py-2">Teacher Interventions</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.length === 0 && !loadingRows ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-4 text-center text-[11px] text-slate-500"
                      >
                        No students or interventions found for this selection.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const ml = row.mlPrediction;
                      const hasPred =
                        ml &&
                        typeof ml.probability === "number" &&
                        !Number.isNaN(ml.probability);
                      const probPct = hasPred
                        ? Math.round((ml.probability || 0) * 100)
                        : null;

                      return (
                        <tr key={row.studentUserId}>
                          {/* Only registration number */}
                          <td className="px-3 py-3 align-top">
                            <div className="font-semibold text-slate-900">
                              {row.registrationNumber || "—"}
                            </div>
                          </td>

                          <td className="px-3 py-3 align-top">
                            <div className="text-sm text-slate-900">
                              {row.name || "—"}
                            </div>
                          </td>

                          <td className="px-3 py-3 align-top">
                            {typeof row.cloScore === "number" ? (
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-800">
                                {row.cloScore.toFixed(2)}%
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                No score yet
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-top">
                            {hasPred ? (
                              <div className="space-y-1">
                                <div className="text-sm font-semibold text-slate-900">
                                  {probPct}% chance
                                </div>
                                <span
                                  className={
                                    "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium " +
                                    riskBadgeClasses(ml.riskLevel)
                                  }
                                >
                                  {ml.riskLevel
                                    ? ml.riskLevel.toUpperCase()
                                    : "UNKNOWN"}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                No prediction
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-top">
                            {row.mlInterventions &&
                            row.mlInterventions.length > 0 ? (
                              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                                {row.mlInterventions.map((iv, idx) => (
                                  <li key={idx}>
                                    <span className="font-semibold">
                                      {iv.issueTag}:{" "}
                                    </span>
                                    {iv.actions?.join("; ")}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                No ML suggestions
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-top">
                            {row.teacherInterventions &&
                            row.teacherInterventions.length > 0 ? (
                              <ul className="space-y-1 text-[11px] text-slate-700">
                                {row.teacherInterventions.map(
                                  (txt, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="flex-1">
                                        {txt}
                                      </span>
                                      <button
                                        onClick={() =>
                                          handleDeleteTeacherIntervention(
                                            row,
                                            idx
                                          )
                                        }
                                        className="text-[10px] px-2 py-0.5 rounded border border-red-200 text-red-600 hover:bg-red-50"
                                      >
                                        Delete
                                      </button>
                                    </li>
                                  )
                                )}
                              </ul>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                None assigned
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-top">
                            <button
                              onClick={() => handleOpenAddModal(row)}
                              className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300"
                            >
                              Add
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-600">
            Select a course, course type, and CLO above to see student
            interventions.
          </div>
        )}
      </div>

      {/* ---------- ADD INTERVENTION MODAL ---------- */}
      {isModalOpen && modalStudent && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white shadow-lg border border-slate-200">
            <form onSubmit={handleSubmitModal}>
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Add Intervention
                </h3>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="text-slate-400 hover:text-slate-600 text-lg leading-none"
                >
                  ×
                </button>
              </div>

              <div className="px-4 py-3 space-y-2">
                <p className="text-xs text-slate-600">
                  <span className="font-semibold">Student:</span>{" "}
                  {modalStudent.registrationNumber || "—"} —{" "}
                  {modalStudent.name || "Unnamed"}
                </p>
                <p className="text-xs text-slate-600">
                  <span className="font-semibold">CLO:</span>{" "}
                  {selectedCloCode} ({selectedPart})
                </p>

                <div className="mt-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Intervention details
                  </label>
                  <textarea
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    rows={4}
                    value={modalText}
                    onChange={(e) => setModalText(e.target.value)}
                    placeholder="E.g., schedule extra lab session, weekly check-ins, meet with advisor..."
                    disabled={modalSaving}
                  />
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={modalSaving}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving || !modalText.trim()}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300"
                >
                  {modalSaving ? "Saving..." : "Add Intervention"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
