
// frontend/src/pages/Dashboards/Teacher/Scores.jsx

import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import BulkMarksUploadModal from "../../../components/BulkMarksUploadModal";

const api = axios.create({ withCredentials: true, baseURL: "/api" });

const PARTS = ["Theory", "Lab"];

// Simple NumberInput component without hooks to avoid issues
const NumberInput = ({
  value,
  onChange,
  min = 0,
  max = 1000,
  step = "1",
  placeholder,
}) => {
  const handleChange = (e) => {
    const v = e.target.value;
    if (v === "") {
      onChange("");
      return;
    }
    const num = Number(v);
    if (Number.isFinite(num) && num >= min && num <= max) {
      onChange(num);
    }
  };

  return (
    <div className="flex flex-col">
      <input
        type="number"
        step={step}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        min={min}
        max={max}
      />
    </div>
  );
};

export default function Scores({ initialCourseId, onBack }) {
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);

  // Course state: locked when initialCourseId is provided
  const [selectedCourse, setSelectedCourse] = useState(initialCourseId || "");
  const [courseLocked, setCourseLocked] = useState(!!initialCourseId);

  const [part, setPart] = useState("Theory");
  const [assessmentTypes, setAssessmentTypes] = useState([]);
  const [assessmentName, setAssessmentName] = useState("");
  const [totalMarks, setTotalMarks] = useState("");
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [clos, setClos] = useState([]);
  const [selectedCLOs, setSelectedCLOs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 2200);
  };

  const loadCourses = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/teachers/me/courses`);
      if (data?.ok === false)
        throw new Error(data?.message || "Failed to load courses");
      setCourses(data?.data || data);
    } catch (e) {
      console.error(e);
      showToast("error", "Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  // Sync selectedCourse when initialCourseId changes (if provided)
  useEffect(() => {
    if (initialCourseId) {
      setSelectedCourse(initialCourseId);
      setCourseLocked(true);
    }
  }, [initialCourseId]);

  // Load CLOs when course or part changes
  useEffect(() => {
    const loadCLOs = async () => {
      if (!selectedCourse) {
        setClos([]);
        return;
      }

      try {
        const { data: cloRes } = await api.get(
          `/courses/${selectedCourse}/clos`
        );

        const closRaw = cloRes?.data || {};
        const arr =
          part === "Lab" ? closRaw.labClos || [] : closRaw.theoryClos || [];
        setClos(
          arr.map((c) => ({
            id: c.cloId,
            label: `${c.cloId}: ${c.description}`,
          }))
        );
      } catch (e) {
        console.error(e);
        showToast("error", "Failed to load CLOs");
      }
    };

    loadCLOs();
  }, [selectedCourse, part]);

  // Load assessment types when course or part changes
  useEffect(() => {
    const loadAssessmentTypes = async () => {
      if (!selectedCourse) {
        setAssessmentTypes([]);
        return;
      }

      try {
        const { data: typesRes } = await api.get(
          `/courses/${selectedCourse}/assessment-types`,
          { params: { part } }
        );
        setAssessmentTypes(typesRes?.data || []);
      } catch (e) {
        console.error(e);
        showToast("error", "Failed to load assessment types");
      }
    };

    loadAssessmentTypes();
  }, [selectedCourse, part]);

  // Load students and assessment data when course or assessment name changes
  useEffect(() => {
    const loadStudents = async () => {
      if (!selectedCourse) {
        setStudents([]);
        setMarks({});
        setTotalMarks("");
        setSelectedCLOs([]);
        return;
      }

      setLoadingStudents(true);
      try {
        if (assessmentName) {
          // With assessmentName → load existing marks
          const { data } = await api.get(
            `/courses/${selectedCourse}/students`,
            {
              params: { assessmentName },
            }
          );

          if (data?.ok === false)
            throw new Error(data?.message || "Failed to load students");
          const rosterRows = data?.data || [];
          setStudents(rosterRows);

          const initialMarks = {};
          rosterRows.forEach((student) => {
            if (student.mark !== undefined && student.mark !== "") {
              initialMarks[student.studentId] = student.mark;
            }
          });
          setMarks(initialMarks);

          if (data.assessmentData) {
            setTotalMarks(data.assessmentData.totalMarks.toString());
            setSelectedCLOs(data.assessmentData.cloIds || []);
          } else {
            // Keep existing local state if user is entering data,
            // only clear if switched assessment?
            // Actually if we just uploaded, we assume backend data is truth.
          }
        } else {
          // No assessmentName → just roster
          const { data } = await api.get(
            `/courses/${selectedCourse}/students`
          );
          if (data?.ok === false)
            throw new Error(data?.message || "Failed to load students");
          const rosterRows = data?.data || [];
          setStudents(rosterRows);
          setMarks({});
          setTotalMarks("");
          setSelectedCLOs([]);
        }
      } catch (e) {
        console.error(e);
        showToast("error", "Failed to load students");
        setStudents([]);
        setMarks({});
        setTotalMarks("");
        setSelectedCLOs([]);
      } finally {
        setLoadingStudents(false);
      }
    };

    loadStudents();
  }, [selectedCourse, assessmentName, refreshTrigger]);

  // Reset when part changes
  useEffect(() => {
    setAssessmentName("");
    setMarks({});
    setTotalMarks("");
    setSelectedCLOs([]);
  }, [part]);

  const allValid = useMemo(() => {
    if (!selectedCourse) return false;
    if (!assessmentName) return false;
    const tm = Number(totalMarks);
    if (!Number.isFinite(tm) || tm <= 0) return false;
    if (!selectedCLOs.length) return false;
    if (!students.length) return false;

    for (const s of students) {
      const v = marks[s.studentId];
      if (v === "" || v === undefined) return false;
      const num = Number(v);
      if (!Number.isFinite(num) || num < 0 || num > tm) return false;
    }
    return true;
  }, [
    selectedCourse,
    assessmentName,
    totalMarks,
    selectedCLOs,
    marks,
    students,
  ]);

  const onMarkChange = (studentId, val) => {
    setMarks((prev) => ({
      ...prev,
      [studentId]: val === "" ? "" : Number(val),
    }));
  };

  const toggleClo = (id) => {
    setSelectedCLOs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const downloadTemplate = async () => {
    try {
      const params = {
        courseId: selectedCourse,
        assessmentName,
        totalMarks,
      };
      const res = await api.get(`/assessments/marks/template`, {
        params,
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `template_${assessmentName || "assessment"}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (e) {
      showToast("error", "Failed to download template");
    }
  };

  // Reset the form after successful save
  const resetForm = () => {
    setAssessmentName("");
    setTotalMarks("");
    setSelectedCLOs([]);
    setMarks({});
    setStudents([]);
  };

  const submit = async () => {
    if (!allValid) {
      showToast("error", "Fix validation errors before submitting");
      return;
    }
    setBusy(true);
    try {
      const rows = students.map((s) => ({
        studentId: s.studentId,
        mark: Number(marks[s.studentId]),
      }));
      const payload = {
        courseId: selectedCourse,
        assessmentName,
        part,
        totalMarks: Number(totalMarks),
        cloIds: selectedCLOs,
        rows,
      };
      const { data } = await api.post("/assessments/marks", payload);
      if (data?.ok === false)
        throw new Error(data?.message || "Submit failed");

      showToast("success", "Marks saved successfully");
      resetForm();
      // Auto-navigate back to manager after success
      setTimeout(() => {
        if (onBack) onBack();
      }, 1500);
    } catch (e) {
      console.error(e);
      showToast(
        "error",
        e?.response?.data?.message || "Submit failed"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      {/* Header with back arrow */}
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900 transition"
            aria-label="Back to Marks Manager"
          >
            <span className="text-lg">&larr;</span>
          </button>
        )}
        <div>
          <h2 className="text-xl md:text-2xl font-semibold text-slate-900">
            Enter Assessment Scores
          </h2>
          <p className="text-sm text-slate-600">
            Select a course and assessment, map CLOs, and record marks.
          </p>
        </div>
      </div>

      {/* Assessment setup card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3 md:px-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Assessment Setup
          </h3>
        </div>
        <div className="px-4 py-4 md:px-6 md:py-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {/* Course (locked if coming from Marks Manager) */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Course
              </label>
              <select
                className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${courseLocked ? "bg-slate-100 text-slate-600" : "bg-white"
                  }`}
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                disabled={loading || courseLocked}
              >
                <option value="">-- Select --</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              {courseLocked && (
                <p className="text-[11px] text-slate-500">
                  Course is locked from Marks Manager selection.
                </p>
              )}
            </div>

            {/* Part */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Part
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                value={part}
                onChange={(e) => setPart(e.target.value)}
              >
                {PARTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Assessment Type */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Assessment Type
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-400"
                value={assessmentName}
                onChange={(e) => setAssessmentName(e.target.value)}
                disabled={!assessmentTypes.length}
              >
                <option value="">-- Select --</option>
                {assessmentTypes.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              {!assessmentTypes.length && selectedCourse && (
                <p className="text-[11px] text-amber-700">
                  No assessment types found for this course/part.
                </p>
              )}
            </div>

            {/* Total Marks */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Total Marks
              </label>
              <NumberInput
                value={totalMarks}
                onChange={setTotalMarks}
                min={1}
                max={1000}
              />
            </div>
          </div>
        </div>
      </div>

      {/* CLO mapping card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 md:px-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Map to CLO(s)
          </h3>
          <span className="text-xs rounded-full bg-slate-100 px-3 py-1 text-slate-700">
            {selectedCLOs.length} selected
          </span>
        </div>
        <div className="px-4 py-4 md:px-6 md:py-5">
          {clos.length ? (
            <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto md:grid-cols-2">
              {clos.map((c) => (
                <label
                  key={c.id}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm hover:bg-slate-100"
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={selectedCLOs.includes(c.id)}
                    onChange={() => toggleClo(c.id)}
                  />
                  <span className="text-slate-800">{c.label}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              No CLOs defined for this course/part.
            </p>
          )}
        </div>
      </div>

      {/* Students table card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 md:px-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Enrolled Students
          </h3>
          <button
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => setShowBulkUpload(true)}
            disabled={!selectedCourse || !assessmentName}
          >
            Bulk Upload via Excel
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-700">
              <tr>
                <th className="px-4 py-2 w-10">#</th>
                <th className="px-4 py-2">Student</th>
                <th className="px-4 py-2">Registration Number</th>
                <th className="px-4 py-2 w-32">Marks</th>
              </tr>
            </thead>
            <tbody>
              {loadingStudents ? (
                <tr>
                  <td className="px-4 py-4 text-center text-slate-600" colSpan={4}>
                    Loading students...
                  </td>
                </tr>
              ) : students.length ? (
                students.map((s, idx) => {
                  const v = marks[s.studentId] ?? "";
                  const invalid =
                    v === "" ||
                    Number(v) < 0 ||
                    (Number.isFinite(Number(totalMarks)) &&
                      Number(v) > Number(totalMarks));
                  return (
                    <tr
                      key={s.studentId}
                      className={
                        "border-t border-slate-100 " +
                        (invalid ? "bg-rose-50" : "bg-white")
                      }
                    >
                      <td className="px-4 py-2 text-slate-700">{idx + 1}</td>
                      <td className="px-4 py-2 text-slate-900">{s.name}</td>
                      <td className="px-4 py-2 text-slate-800">{s.userId}</td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                          value={v}
                          onChange={(e) =>
                            onMarkChange(s.studentId, e.target.value)
                          }
                          min="0"
                          max={totalMarks}
                          placeholder="Marks"
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="px-4 py-4 text-center text-slate-600" colSpan={4}>
                    No students enrolled or course not selected.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submit button */}
      <div className="flex gap-3">
        <button
          className={
            "inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm transition " +
            (allValid && !busy
              ? "bg-indigo-600 hover:bg-indigo-700"
              : "bg-slate-400 cursor-not-allowed")
          }
          onClick={submit}
          disabled={!allValid || busy}
        >
          {busy ? "Saving..." : "Submit Marks"}
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={
            "fixed bottom-4 right-4 rounded-lg px-4 py-2 text-sm text-white shadow-lg " +
            (toast.type === "error" ? "bg-rose-600" : "bg-emerald-600")
          }
        >
          {toast.message}
        </div>
      )}

      {/* Bulk Upload Modal */}
      <BulkMarksUploadModal
        show={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        courseId={selectedCourse}
        assessmentName={assessmentName}
        part={part}
        totalMarks={totalMarks}
        cloIds={selectedCLOs}
        onUploadSuccess={() => {
          setRefreshTrigger((p) => p + 1);
          // Auto-navigate back to manager after success
          setTimeout(() => {
            if (onBack) onBack();
          }, 1600);
        }}
      />
    </div>
  );
}

