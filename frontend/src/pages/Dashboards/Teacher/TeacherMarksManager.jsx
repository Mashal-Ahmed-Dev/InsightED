// // frontend/src/pages/Dashboards/Teacher/TeacherMarksManager.jsx

// import { useEffect, useState } from "react";
// import axios from "axios";

// import CourseDropdown from "../../../components/CourseDropdown";
// import AssessmentSearchBar from "../../../components/AssessmentSearchBar";
// import AssessmentTile from "../../../components/AssessmentTile";
// import BulkUploadModal from "../../../components/BulkUploadModal";
// import MarksDetailModal from "../../../components/MarksDetailModal";

// // Existing Scores page (modified to accept initialCourseId + onBack)
// import Scores from "./Scores";

// export default function TeacherMarksManager() {
//   // ---------- STATE ----------
//   const [courses, setCourses] = useState([]);
//   const [selectedCourse, setSelectedCourse] = useState(null);

//   const [assessments, setAssessments] = useState([]);
//   const [searchTerm, setSearchTerm] = useState("");

//   const [showBulkUpload, setShowBulkUpload] = useState(false);
//   const [loading, setLoading] = useState(false);

//   const [showMarksModal, setShowMarksModal] = useState(false);
//   const [selectedAssessment, setSelectedAssessment] = useState(null);

//   // When true, we render Scores.jsx instead of the Marks Manager UI
//   const [showScoresPage, setShowScoresPage] = useState(false);

//   // ---------- EFFECTS ----------

//   // Fetch courses assigned to this teacher
//   useEffect(() => {
//     const fetchCourses = async () => {
//       try {
//         const res = await axios.get("/api/teachers/me/courses", {
//           params: { category: "All" },
//         });
//         setCourses(res.data.data || []);
//       } catch (err) {
//         console.error("Failed to load teacher courses", err);
//       }
//     };

//     fetchCourses();
//   }, []);

//   // Fetch assessments for selected course
//   const loadAssessments = async (courseId) => {
//     if (!courseId) return;
//     setLoading(true);
//     try {
//       const res = await axios.get(
//         `/api/courses/${courseId}/assessments/summary`
//       );
//       setAssessments(res.data.data || []);
//     } catch (err) {
//       console.error("Failed to load assessments", err);
//     }
//     setLoading(false);
//   };

//   useEffect(() => {
//     if (selectedCourse) {
//       setSelectedAssessment(null);
//       setShowMarksModal(false);
//       loadAssessments(selectedCourse);
//     } else {
//       setAssessments([]);
//     }
//   }, [selectedCourse]);

//   // ---------- HANDLERS ----------

//   const openAssessmentDetails = (assessment) => {
//     if (!selectedCourse) return;
//     setSelectedAssessment(assessment);
//     setShowMarksModal(true);
//   };

//   const filteredAssessments = assessments.filter((a) =>
//     a.assessmentName.toLowerCase().includes(searchTerm.toLowerCase())
//   );

//   // ---------- VIEW SWITCH ----------
//   // All hooks MUST be above this conditional

//   if (showScoresPage) {
//     return (
//       <Scores
//         initialCourseId={selectedCourse}
//         onBack={() => setShowScoresPage(false)}
//       />
//     );
//   }

//   // ---------- MAIN MARKS MANAGER UI ----------
//   return (
//     <div className="p-6 max-w-6xl mx-auto">
//       <h1 className="text-3xl font-bold mb-6">Marks Manager</h1>

//       {/* Course Dropdown */}
//       <CourseDropdown
//         courses={courses}
//         selectedCourse={selectedCourse}
//         onChange={setSelectedCourse}
//       />

//       {/* Search + Buttons Row */}
//       <div className="flex justify-between items-center mt-6">
//         <AssessmentSearchBar value={searchTerm} onChange={setSearchTerm} />

//         <div className="flex gap-3">
//           {/* Add / Update → show Scores page with locked course */}
//           <button
//             className="bg-green-600 text-white px-4 py-2 rounded disabled:bg-gray-400"
//             disabled={!selectedCourse}
//             onClick={() => setShowScoresPage(true)}
//           >
//             Add / Update Assessment
//           </button>

//           <button
//             className="bg-blue-600 text-white px-4 py-2 rounded disabled:bg-gray-400"
//             disabled={!selectedCourse}
//             onClick={() => setShowBulkUpload(true)}
//           >
//             Bulk Upload Marks
//           </button>
//         </div>
//       </div>

//       {/* Assessment List */}
//       <div className="mt-8">
//         {loading && <p>Loading assessments...</p>}

//         {!loading && filteredAssessments.length === 0 && (
//           <p className="text-gray-600">No assessments found for this search.</p>
//         )}

//         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//           {filteredAssessments.map((assessment) => (
//             <AssessmentTile
//               key={assessment._id}
//               assessment={assessment}
//               courseId={selectedCourse}
//               refresh={() => loadAssessments(selectedCourse)}
//               onOpen={() => openAssessmentDetails(assessment)}
//             />
//           ))}
//         </div>
//       </div>

//       {/* Bulk Upload Modal */}
//       {showBulkUpload && (
//         <BulkUploadModal
//           courseId={selectedCourse}
//           onClose={() => setShowBulkUpload(false)}
//           onRefresh={() => loadAssessments(selectedCourse)}
//         />
//       )}

//       {/* Marks Detail Modal (scrollable popup) */}
//       {showMarksModal && selectedAssessment && (
//         <MarksDetailModal
//           courseId={selectedCourse}
//           assessment={selectedAssessment}
//           onClose={() => setShowMarksModal(false)}
//         />
//       )}
//     </div>
//   );
// }
// frontend/src/pages/Dashboards/Teacher/TeacherMarksManager.jsx

import { useEffect, useState } from "react";
import axios from "axios";

import CourseDropdown from "../../../components/CourseDropdown";
import AssessmentSearchBar from "../../../components/AssessmentSearchBar";
import AssessmentTile from "../../../components/AssessmentTile";
import MarksDetailModal from "../../../components/MarksDetailModal";

// Existing Scores page (modified to accept initialCourseId + onBack)
import Scores from "./Scores";

export default function TeacherMarksManager() {
  // ---------- STATE ----------
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [assessments, setAssessments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showMarksModal, setShowMarksModal] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  // When true, we render Scores.jsx instead of the Marks Manager UI
  const [showScoresPage, setShowScoresPage] = useState(false);

  // ---------- EFFECTS ----------

  // Fetch courses assigned to this teacher
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await axios.get("/api/teachers/me/courses", {
          params: { category: "All" },
        });
        setCourses(res.data.data || []);
      } catch (err) {
        console.error("Failed to load teacher courses", err);
      }
    };

    fetchCourses();
  }, []);

  // Fetch assessments for selected course
  const loadAssessments = async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    try {
      const res = await axios.get(
        `/api/courses/${courseId}/assessments/summary`
      );
      setAssessments(res.data.data || []);
    } catch (err) {
      console.error("Failed to load assessments", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (selectedCourse) {
      setSelectedAssessment(null);
      setShowMarksModal(false);
      loadAssessments(selectedCourse);
    } else {
      setAssessments([]);
    }
  }, [selectedCourse]);

  // ---------- HANDLERS ----------

  const openAssessmentDetails = (assessment) => {
    if (!selectedCourse) return;
    setSelectedAssessment(assessment);
    setShowMarksModal(true);
  };

  const filteredAssessments = assessments.filter((a) =>
    a.assessmentName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ---------- VIEW SWITCH ----------
  // All hooks MUST be above this conditional

  if (showScoresPage) {
    return (
      <Scores
        initialCourseId={selectedCourse}
        onBack={() => {
          setShowScoresPage(false);
          if (selectedCourse) loadAssessments(selectedCourse);
        }}
      />
    );
  }

  // ---------- MAIN MARKS MANAGER UI ----------
  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
          Marks Manager
        </h1>
        <p className="text-sm text-slate-600">
          Select a course, search assessments, upload marks, and view details.
        </p>
      </div>

      {/* Top card: Course + Search + Actions */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm px-4 py-4 md:px-6 md:py-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          {/* Course selection (left side) */}
          <div className="w-full md:max-w-md">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-700">
              Select Course
            </h2>
            <CourseDropdown
              courses={courses}
              selectedCourse={selectedCourse}
              onChange={setSelectedCourse}
            />
          </div>

          {/* Search + Buttons (right side) */}
          <div className="w-full md:max-w-xl flex flex-col gap-3">
            <div>
              <span className="block mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
                Search Assessment
              </span>
              <AssessmentSearchBar
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>

            <div className="flex flex-wrap justify-start md:justify-end gap-3">
              {/* Add / Update → show Scores page with locked course */}
              <button
                className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                disabled={!selectedCourse}
                onClick={() => setShowScoresPage(true)}
              >
                Manage Assessment & Marks
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* Assessments list card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 md:px-6">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Assessments
            </h2>
            <p className="text-xs text-slate-500">
              {selectedCourse
                ? "Click an assessment to view marks or manage it."
                : "Select a course to view its assessments."}
            </p>
          </div>
          {selectedCourse && (
            <span className="text-xs rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
              {filteredAssessments.length} found
            </span>
          )}
        </div>

        <div className="px-4 py-4 md:px-6 md:py-5">
          {loading && (
            <p className="text-sm text-slate-600">Loading assessments...</p>
          )}

          {!loading && !selectedCourse && (
            <p className="text-sm text-slate-500">
              Please select a course above to see its assessments.
            </p>
          )}

          {!loading &&
            selectedCourse &&
            filteredAssessments.length === 0 && (
              <p className="text-sm text-slate-500">
                No assessments found for this search.
              </p>
            )}

          {!loading && filteredAssessments.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredAssessments.map((assessment) => (
                <AssessmentTile
                  key={assessment._id}
                  assessment={assessment}
                  courseId={selectedCourse}
                  refresh={() => loadAssessments(selectedCourse)}
                  onOpen={() => openAssessmentDetails(assessment)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Marks Detail Modal (scrollable popup) */}
      {
        showMarksModal && selectedAssessment && (
          <MarksDetailModal
            courseId={selectedCourse}
            assessment={selectedAssessment}
            onClose={() => setShowMarksModal(false)}
          />
        )
      }
    </div >
  );
}
