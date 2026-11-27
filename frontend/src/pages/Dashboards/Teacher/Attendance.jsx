
// frontend/src/pages/Dashboards/Teacher/Attendance.jsx

import { useEffect, useMemo, useState } from "react";
import { getCourses } from "../../../api/coursesApi";
import { getAttendanceSheet, saveAttendanceSheet } from "../../../api/attendanceApi";

const STATUSES = ["present", "absent"];
const CLASS_TYPES = ["Theory", "Lab"];

export default function Attendance({ initialCourseId, initialDate, onBack, onSaveSuccess, isNewSession = false }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState(initialCourseId || "");

  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const [dateStr, setDateStr] = useState(initialDate || today);

  const [rows, setRows] = useState([]);

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);

  const [sessionLabel, setSessionLabel] = useState(null); // "Class 1", "Lab 2"
  const [classType, setClassType] = useState("Theory");
  const [startTime, setStartTime] = useState(""); // "HH:MM"
  const [endTime, setEndTime] = useState("");
  const [description, setDescription] = useState("");

  // For header "All Present / All Absent" quick radios
  const [headerStatus, setHeaderStatus] = useState("");

  const [toast, setToast] = useState(null);

  const presentCount = useMemo(
    () => rows.filter((r) => r.status === "present").length,
    [rows]
  );
  const absentCount = useMemo(
    () => rows.filter((r) => r.status === "absent").length,
    [rows]
  );
  const totalCount = rows.length;

  // ✅ ALL students must be marked (no blanks)
  const allMarked = useMemo(
    () => rows.length > 0 && rows.every((r) => STATUSES.includes(r.status)),
    [rows]
  );

  // ✅ Global form validity for Save button
  const isFormValid =
    !!courseId &&
    !!dateStr &&
    !!startTime &&
    !!endTime &&
    allMarked &&
    !loadingSheet &&
    !saving;

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 2200);
  };

  const pickData = (res) => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (res?.ok && Array.isArray(res?.data)) return res.data;
    return null;
  };

  // Sync course & date from parent
  useEffect(() => {
    if (initialCourseId) {
      setCourseId(initialCourseId);
    }
  }, [initialCourseId]);

  useEffect(() => {
    if (initialDate) {
      setDateStr(initialDate);
    }
  }, [initialDate]);

  // 1) Load courses
  useEffect(() => {
    (async () => {
      setLoadingCourses(true);
      try {
        const res = await getCourses();
        const data = pickData(res) ?? res?.courses ?? [];
        const arr = Array.isArray(data) ? data : [];
        setCourses(arr);

        // Only auto-select first course if not coming from manager
        if (!initialCourseId && arr.length && !courseId) {
          setCourseId(arr[0]._id);
        }
      } catch (e) {
        console.error("[Attendance] getCourses", e);
        showToast("error", "Failed to load courses");
      } finally {
        setLoadingCourses(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Load sheet when course/date changes
  useEffect(() => {
    if (!courseId || !dateStr) {
      setRows([]);
      setSessionLabel(null);
      setClassType("Theory");
      setStartTime("");
      setEndTime("");
      setDescription("");
      setHeaderStatus("");
      return;
    }

    (async () => {
      setLoadingSheet(true);
      try {
        const res = await getAttendanceSheet(courseId, dateStr);
        if (!res?.ok) {
          showToast("error", res?.message || "Failed to load sheet");
          setRows([]);
          setSessionLabel(null);
          setClassType("Theory");
          setStartTime("");
          setEndTime("");
          setDescription("");
          setHeaderStatus("");
          return;
        }

        const sheet = res.data;

        // If creating a new session, only load student roster with blank statuses
        // Don't load existing session's meta fields (startTime, endTime, etc.)
        if (isNewSession) {
          setSessionLabel(null); // Will be auto-generated on save
          setClassType("Theory");
          setStartTime("");
          setEndTime("");
          setDescription("");
          setHeaderStatus("");

          // Map rows with blank status for new session
          const mapped = (sheet.rows || []).map((r) => ({
            studentId: r.studentId,
            name: r.name || "",
            registrationNumber: r.registrationNumber || "",
            status: "", // Blank status for new session
            theoryPct: typeof r.theoryPct === "number" ? r.theoryPct : 0,
            labPct: typeof r.labPct === "number" ? r.labPct : 0,
          }));
          setRows(mapped);
        } else {
          // Editing existing session - load all meta fields
          setSessionLabel(sheet.sessionLabel || null);
          setClassType(sheet.classType || "Theory");
          setStartTime(sheet.startTime || "");
          setEndTime(sheet.endTime || "");
          setDescription(sheet.description || "");
          setHeaderStatus("");

          // Map rows from backend
          const mapped = (sheet.rows || []).map((r) => {
            const status = STATUSES.includes(r.status) ? r.status : "";
            const theoryPct =
              typeof r.theoryPct === "number" && !Number.isNaN(r.theoryPct)
                ? r.theoryPct
                : 0;
            const labPct =
              typeof r.labPct === "number" && !Number.isNaN(r.labPct)
                ? r.labPct
                : 0;

            return {
              studentId: r.studentId,
              name: r.name || "",
              registrationNumber: r.registrationNumber || "",
              status,
              theoryPct,
              labPct,
            };
          });
          setRows(mapped);
        }
      } catch (e) {
        console.error("[Attendance] getAttendanceSheet", e);
        showToast("error", "Failed to load sheet");
        setRows([]);
        setSessionLabel(null);
        setClassType("Theory");
        setStartTime("");
        setEndTime("");
        setDescription("");
        setHeaderStatus("");
      } finally {
        setLoadingSheet(false);
      }
    })();
  }, [courseId, dateStr, isNewSession]);

  // 3) helpers
  const setStatus = (studentId, status) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  };

  const markAll = (status) => {
    if (!STATUSES.includes(status)) return;
    setRows((prev) => prev.map((r) => ({ ...r, status })));
    setHeaderStatus(status);
  };

  const timeToMinutes = (t) => {
    if (!t) return null;
    const [h, m] = t.split(":").map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return { total: h * 60 + m, minutes: m };
  };

  const isOnQuarter = (t) => {
    const parts = timeToMinutes(t);
    if (!parts) return false;
    return parts.minutes % 15 === 0;
  };

  // 4) save entire day WITH strong validation
  const saveDay = async () => {
    if (!courseId) {
      showToast("error", "Please select a course.");
      return;
    }

    if (!dateStr) {
      showToast("error", "Please select a class date.");
      return;
    }

    if (!startTime || !endTime) {
      showToast("error", "Please select both start and end time for the class.");
      return;
    }

    if (!isOnQuarter(startTime) || !isOnQuarter(endTime)) {
      showToast("error", "Time must be in 15-minute steps (e.g., 09:00, 09:15, 09:30).");
      return;
    }

    const startParts = timeToMinutes(startTime);
    const endParts = timeToMinutes(endTime);

    if (!startParts || !endParts || endParts.total <= startParts.total) {
      showToast("error", "Class end time must be greater than start time.");
      return;
    }

    if (!rows.length) {
      showToast("error", "No students found for this course.");
      return;
    }

    if (!allMarked) {
      showToast(
        "error",
        "Attendance for all students must be marked as Present or Absent."
      );
      return;
    }

    try {
      setSaving(true);
      const payload = {
        courseId,
        date: dateStr,
        classType,
        startTime,
        endTime,
        description,
        rows: rows.map((r) => ({
          studentId: r.studentId,
          status: r.status,
        })),
      };
      const res = await saveAttendanceSheet(payload);
      if (res?.ok) {
        showToast("success", "Attendance saved");
        // Navigate back to manager after short delay to show toast
        if (onSaveSuccess) {
          setTimeout(() => {
            onSaveSuccess();
          }, 1000);
        }
      } else {
        showToast("error", res?.message || "Save failed");
      }
    } catch (e) {
      console.error("[Attendance] saveDay", e);
      showToast("error", "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header with optional back button */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="text-slate-600 hover:text-slate-900 text-xl"
              aria-label="Back to Attendance Manager"
            >
              ←
            </button>
          )}
          <div>
            <h2 className="text-2xl md:text-3xl font-semibold text-slate-900">
              Record Attendance
            </h2>
            <p className="text-sm text-slate-600">
              Mark presence for each enrolled student and keep a log of what you
              taught.
            </p>
            {sessionLabel && (
              <div className="mt-1 inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-800">
                Session: {sessionLabel}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Meta controls: Course, Date, Class Type, Time */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm px-4 py-4 md:px-6 md:py-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Course (locked if coming from previous page) */}
          <div className="flex flex-col">
            <label className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
              Course
            </label>
            <select
              className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${initialCourseId ? "bg-slate-100 cursor-not-allowed" : ""
                }`}
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              disabled={loadingCourses || !!initialCourseId}
            >
              <option value="">
                {loadingCourses ? "Loading..." : "Select course"}
              </option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title || c.code
                    ? `${c.title} (${c.code || "—"})`
                    : c._id}
                </option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div className="flex flex-col">
            <label className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
              Date
            </label>
            <input
              type="date"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
            />
          </div>

          {/* Class Type */}
          <div className="flex flex-col">
            <label className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
              Class Type
            </label>
            <select
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={classType}
              onChange={(e) => setClassType(e.target.value)}
            >
              {CLASS_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>

          {/* Start Time (15-minute steps) */}
          <div className="flex flex-col">
            <label className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
              Start Time
            </label>
            <input
              type="time"
              step="900"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
            <span className="mt-1 text-[11px] text-slate-500">
              Use 15-minute intervals (e.g., 09:00, 09:15, 09:30)
            </span>
          </div>

          {/* End Time (15-minute steps) */}
          <div className="flex flex-col">
            <label className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
              End Time
            </label>
            <input
              type="time"
              step="900"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
            <span className="mt-1 text-[11px] text-slate-500">
              Must be later than start time (15-minute steps)
            </span>
          </div>
        </div>

        {/* Description / topics covered */}
        <div className="flex flex-col">
          <label className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
            Topics / Description of Class
          </label>
          <textarea
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-[80px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write briefly what was covered in this class..."
          />
        </div>
      </div>

      {/* Summary tiles */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Total Students
          </span>
          <span className="mt-1 text-2xl font-bold text-slate-900">
            {totalCount}
          </span>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 shadow-sm flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Present
          </span>
          <span className="mt-1 text-2xl font-bold text-emerald-900">
            {presentCount}
          </span>
        </div>
        <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 shadow-sm flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wide text-rose-700">
            Absent
          </span>
          <span className="mt-1 text-2xl font-bold text-rose-900">
            {absentCount}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 w-12">
                #
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700">
                Student
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700">
                Registration Number
              </th>
              {/* No "Status" label; header radios only */}
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 w-56">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-3 text-[11px] text-slate-700">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="radio"
                        name="all-status"
                        checked={headerStatus === "present"}
                        onChange={() => markAll("present")}
                      />
                      <span>P (All Present)</span>
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="radio"
                        name="all-status"
                        checked={headerStatus === "absent"}
                        onChange={() => markAll("absent")}
                      />
                      <span>A (All Absent)</span>
                    </label>
                  </div>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {!courseId ? (
              <tr>
                <td className="px-4 py-4 text-slate-500" colSpan={4}>
                  Select a course and date to load the attendance sheet.
                </td>
              </tr>
            ) : loadingSheet ? (
              <tr>
                <td className="px-4 py-4 text-slate-500" colSpan={4}>
                  Loading sheet…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-slate-500" colSpan={4}>
                  No students enrolled for this course.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr
                  key={r.studentId}
                  className="border-t border-slate-100 hover:bg-slate-50/60"
                >
                  <td className="px-4 py-3 text-slate-700 align-top">
                    {i + 1}
                  </td>
                  <td className="px-4 py-3 text-slate-800 align-top">
                    <div className="font-medium">{r.name}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      T:{r.theoryPct ?? 0}% / L:{r.labPct ?? 0}%
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 align-top">
                    {r.registrationNumber}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-center gap-6 text-sm text-slate-800">
                      <label className="inline-flex items-center gap-1">
                        <input
                          type="radio"
                          name={`status-${r.studentId}`}
                          value="present"
                          checked={r.status === "present"}
                          onChange={() => setStatus(r.studentId, "present")}
                        />
                        <span>P</span>
                      </label>
                      <label className="inline-flex items-center gap-1">
                        <input
                          type="radio"
                          name={`status-${r.studentId}`}
                          value="absent"
                          checked={r.status === "absent"}
                          onChange={() => setStatus(r.studentId, "absent")}
                        />
                        <span>A</span>
                      </label>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Save button at the bottom-right */}
      <div className="flex justify-end">
        <button
          className="inline-flex items-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
          onClick={saveDay}
          disabled={!isFormValid}
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>

      {toast && (
        <div
          className={`fixed bottom-4 right-4 px-4 py-2 rounded shadow text-white ${toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
            }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
