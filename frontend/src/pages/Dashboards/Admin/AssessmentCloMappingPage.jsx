import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const THEORY_ASSESSMENTS = [
  { assessmentName: "Quiz1", part: "Theory" },
  { assessmentName: "Quiz2", part: "Theory" },
  { assessmentName: "Quiz3", part: "Theory" },
  { assessmentName: "Quiz4", part: "Theory" },
  { assessmentName: "Assignment1", part: "Theory" },
  { assessmentName: "Assignment2", part: "Theory" },
  { assessmentName: "Assignment3", part: "Theory" },
  { assessmentName: "Assignment4", part: "Theory" },
  { assessmentName: "Midterm", part: "Theory" },
  { assessmentName: "Final", part: "Theory" },
];

const LAB_ASSESSMENTS = [
  { assessmentName: "LabAssignment1", part: "Lab" },
  { assessmentName: "LabAssignment2", part: "Lab" },
  { assessmentName: "LabAssignment3", part: "Lab" },
  { assessmentName: "LabAssignment4", part: "Lab" },
  { assessmentName: "LabMidterm", part: "Lab" },
  { assessmentName: "LabFinal", part: "Lab" },
];

export default function AssessmentCloMappingPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [course, setCourse] = useState(null);

  const [theoryClos, setTheoryClos] = useState([]);
  const [labClos, setLabClos] = useState([]);
  const [assessments, setAssessments] = useState([]);

  const [activeTab, setActiveTab] = useState("Theory");
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingCourseData, setLoadingCourseData] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const hasLab = useMemo(() => labClos && labClos.length > 0, [labClos]);

  // -----------------------------
  // Load course list once
  // -----------------------------
  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      setLoadingCourses(true);
      setError("");
      try {
        const res = await axios.get("/api/courses");
        if (cancelled) return;

        const list = res.data?.data || res.data || [];
        setCourses(list);

        if (list.length > 0) {
          setSelectedCourseId(list[0]._id || list[0].id);
        }
      } catch (err) {
        console.error("[ASSESSMENT PLAN] loadCourses error", err);
        setError(
          err.response?.data?.message || "Failed to load courses list."
        );
      } finally {
        if (!cancelled) setLoadingCourses(false);
      }
    }

    loadCourses();
    return () => {
      cancelled = true;
    };
  }, []);

  // -----------------------------
  // When selected course changes, load its CLOs + plan
  // -----------------------------
  useEffect(() => {
    if (!selectedCourseId) {
      setCourse(null);
      setTheoryClos([]);
      setLabClos([]);
      setAssessments([]);
      return;
    }

    let cancelled = false;

    async function loadCourseData() {
      setLoadingCourseData(true);
      setError("");
      setSuccess("");

      try {
        // 0) lookup course in cached list (nice for header)
        const c = courses.find(
          (co) => String(co._id || co.id) === String(selectedCourseId)
        );
        setCourse(c || null);

        // 1) Load CLOs
        const cloRes = await axios.get(
          `/api/courses/${selectedCourseId}/clos`
        );
        if (cancelled) return;

        const cloData = cloRes.data?.data || cloRes.data || {};
        const tClos = cloData.theoryClos || [];
        const lClos = cloData.labClos || [];
        setTheoryClos(tClos);
        setLabClos(lClos);

        // 2) Load existing assessment plan
        const planRes = await axios.get(
          `/api/courses/${selectedCourseId}/assessment-plan`
        );
        if (cancelled) return;

        const plan = planRes.data?.data || planRes.data || {};
        const existing = Array.isArray(plan.assessments)
          ? plan.assessments
          : [];

        const base = [...THEORY_ASSESSMENTS];
        if (lClos.length > 0) {
          base.push(...LAB_ASSESSMENTS);
        }

        // Merge DB plan into base definition
        const merged = base.map((row) => {
          const match = existing.find(
            (e) =>
              e.assessmentName === row.assessmentName &&
              e.part === row.part
          );
          return {
            assessmentName: row.assessmentName,
            part: row.part,
            // keep totalMarks internally as number, but not used in UI
            totalMarks:
              typeof match?.totalMarks === "number" ? match.totalMarks : 0,
            cloIds: Array.isArray(match?.cloIds) ? match.cloIds : [],
          };
        });

        // Include any extra custom records if present (edge case)
        const extra = existing.filter(
          (e) =>
            !merged.some(
              (m) =>
                m.assessmentName === e.assessmentName &&
                m.part === e.part
            )
        );

        setAssessments([...merged, ...extra]);
      } catch (err) {
        console.error("[ASSESSMENT PLAN] loadCourseData error", err);
        setError(
          err.response?.data?.message ||
            "Failed to load CLOs / mapping for this course."
        );
      } finally {
        if (!cancelled) setLoadingCourseData(false);
      }
    }

    loadCourseData();
    return () => {
      cancelled = true;
    };
  }, [selectedCourseId, courses]);

  // -----------------------------
  // Handlers
  // -----------------------------
  function handleToggleClo(assessmentName, part, cloCode) {
    setAssessments((prev) =>
      prev.map((a) => {
        if (a.assessmentName !== assessmentName || a.part !== part) return a;
        const exists = a.cloIds.includes(cloCode);
        return {
          ...a,
          cloIds: exists
            ? a.cloIds.filter((c) => c !== cloCode)
            : [...a.cloIds, cloCode],
        };
      })
    );
  }

  async function handleSave() {
    if (!selectedCourseId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        assessments: assessments.map((a) => ({
          assessmentName: a.assessmentName,
          part: a.part,
          cloIds: a.cloIds,
        })),
      };

      await axios.post(
        `/api/courses/${selectedCourseId}/assessment-plan`,
        payload
      );

      setSuccess("Assessment–CLO mapping saved successfully.");
    } catch (err) {
      console.error("[ASSESSMENT PLAN] save error", err);
      setError(
        err.response?.data?.message ||
          "Failed to save assessment–CLO mapping."
      );
    } finally {
      setSaving(false);
    }
  }

  // -----------------------------
  // Derived data
  // -----------------------------
  const theoryRows = useMemo(
    () => assessments.filter((a) => a.part === "Theory"),
    [assessments]
  );
  const labRows = useMemo(
    () => assessments.filter((a) => a.part === "Lab"),
    [assessments]
  );

  const activeRows = activeTab === "Theory" ? theoryRows : labRows;
  const activeClos = activeTab === "Theory" ? theoryClos : labClos;

  function renderCloChips(clos) {
    if (!clos || clos.length === 0)
      return (
        <p className="text-xs text-slate-500">
          No CLOs defined for this part.
        </p>
      );

    return (
      <div className="flex flex-wrap gap-2 mt-2">
        {clos.map((clo) => (
          <div
            key={clo._id || clo.cloId}
            className="inline-flex flex-col px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
          >
            <span className="font-semibold text-xs text-slate-800">
              {clo.cloId}
            </span>
            <span className="text-[11px] text-slate-500 line-clamp-2">
              {clo.description}
            </span>
          </div>
        ))}
      </div>
    );
  }

  const isLoading = loadingCourses || loadingCourseData;

  // -----------------------------
  // Render
  // -----------------------------
  return (
    <div className="min-h-full bg-slate-50 px-2 sm:px-4 py-4">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Assessment–CLO Mapping
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Define which assessments (quizzes, assignments, exams) are mapped
              to which CLOs. Marks and total marks will be entered later during
              grade entry.
            </p>
          </div>

          {/* Course selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-600">
              Course
            </label>
            <select
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
            >
              <option value="">Select course...</option>
              {courses.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {(c.courseCode || c.code || "").toUpperCase()} —{" "}
                  {c.courseName || c.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        {(error || success) && (
          <div className="space-y-2">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-700">
                {success}
              </div>
            )}
          </div>
        )}

        {!selectedCourseId ? (
          <div className="mt-6 text-sm text-slate-500">
            Please select a course to start mapping assessments to CLOs.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[320px,minmax(0,1fr)] gap-4 lg:gap-6">
            {/* Left: CLO overview */}
            <aside className="space-y-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  CLO Overview
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Review the CLOs for this course. Use them on the right to map
                  each assessment.
                </p>

                <div className="mt-4">
                  <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                    Theory CLOs
                  </h3>
                  {renderCloChips(theoryClos)}
                </div>

                {hasLab && (
                  <div className="mt-4">
                    <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                      Lab CLOs
                    </h3>
                    {renderCloChips(labClos)}
                  </div>
                )}
              </div>
            </aside>

            {/* Right: mapping table */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-5 flex flex-col">
              {/* Tabs */}
              <div className="flex gap-2 border-b border-slate-100 mb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("Theory")}
                  className={`px-3 py-2 text-xs sm:text-sm font-medium border-b-2 -mb-px transition ${
                    activeTab === "Theory"
                      ? "border-indigo-500 text-indigo-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Theory Assessments
                </button>
                {hasLab && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("Lab")}
                    className={`px-3 py-2 text-xs sm:text-sm font-medium border-b-2 -mb-px transition ${
                      activeTab === "Lab"
                        ? "border-indigo-500 text-indigo-600"
                        : "border-transparent text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Lab Assessments
                  </button>
                )}
              </div>

              {isLoading ? (
                <div className="flex-1 flex items-center justify-center text-xs sm:text-sm text-slate-500">
                  Loading CLOs and mapping for this course...
                </div>
              ) : activeRows.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs sm:text-sm text-slate-500">
                  No assessments defined for this part.
                </div>
              ) : (
                <div className="flex-1 flex flex-col">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/60">
                          <th className="text-left px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-600">
                            Assessment
                          </th>
                          <th className="text-left px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-600">
                            Mapped CLOs
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeRows.map((row) => (
                          <tr
                            key={`${row.part}-${row.assessmentName}`}
                            className="border-b border-slate-50 hover:bg-slate-50/60"
                          >
                            <td className="px-3 py-3 align-top">
                              <div className="font-medium text-slate-900">
                                {row.assessmentName}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {row.part === "Theory" ? "Theory" : "Lab"} part
                              </div>
                            </td>

                            <td className="px-3 py-3">
                              {activeClos && activeClos.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {activeClos.map((clo) => {
                                    const cloCode = clo.cloId;
                                    const checked = row.cloIds.includes(
                                      cloCode
                                    );
                                    return (
                                      <label
                                        key={clo._id || clo.cloId}
                                        className={`inline-flex items-center gap-1 rounded-full border px-2 sm:px-3 py-1 text-[11px] sm:text-xs cursor-pointer transition ${
                                          checked
                                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          className="hidden"
                                          checked={checked}
                                          onChange={() =>
                                            handleToggleClo(
                                              row.assessmentName,
                                              row.part,
                                              cloCode
                                            )
                                          }
                                        />
                                        <span className="font-semibold">
                                          {cloCode}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              ) : (
                                <span className="text-[11px] sm:text-xs text-slate-400">
                                  No CLOs available for this part.
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Changes are not applied until you press{" "}
                      <span className="font-semibold text-slate-700">
                        Save mapping
                      </span>
                      .
                    </p>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {saving ? "Saving..." : "Save mapping"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
