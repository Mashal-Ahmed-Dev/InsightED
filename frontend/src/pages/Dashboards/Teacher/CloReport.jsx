// CloReport.jsx
import { useEffect, useMemo, useState } from "react";
import http from "../../../api/http";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

// For ordering CLOs like CLO-1, CLO-2, ...
function cloOrderKey(clo) {
  const code = clo?.cloCode || clo?.cloId || "";
  const match = String(code).match(/(\d+)/);
  const num = match ? parseInt(match[1], 10) : 0;
  return { num, code: String(code) };
}

export default function CloReport() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [cloData, setCloData] = useState(null); // { course, clos, rows }
  const [selectedCloId, setSelectedCloId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingClo, setLoadingClo] = useState(false);
  const [error, setError] = useState("");

  // ─────────────────────────────────────────────
  // 1) Load teacher courses on mount
  // ─────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");

        const res = await http.get("/teachers/me/courses", {
          params: { category: "All" },
        });

        const courseList = res.data?.data || [];
        setCourses(courseList);

        if (courseList.length) {
          setSelectedCourseId(courseList[0]._id);
        } else {
          setSelectedCourseId("");
        }
      } catch (err) {
        console.error("Failed to load teacher courses for CLO report", err);
        setError("Failed to load your courses.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ─────────────────────────────────────────────
  // 2) Load CLO scores when course changes
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (!selectedCourseId) {
      setCloData(null);
      setSelectedCloId("");
      return;
    }

    (async () => {
      try {
        setLoadingClo(true);
        setError("");

        const res = await http.get("/teacher-reports/course-clo-scores", {
          params: { courseId: selectedCourseId },
        });

        const data = res.data?.data || null;
        setCloData(data);

        const clos = data?.clos || [];
        if (clos.length) {
          // sort and pick first CLO
          const sorted = [...clos].sort((a, b) => {
            const ka = cloOrderKey(a);
            const kb = cloOrderKey(b);
            if (ka.num !== kb.num) return ka.num - kb.num;
            return ka.code.localeCompare(kb.code);
          });
          setSelectedCloId(sorted[0].cloId);
        } else {
          setSelectedCloId("");
        }
      } catch (err) {
        console.error("Failed to load CLO scores for course", err);
        if (err?.response?.status === 403) {
          setError(
            "You are not authorized to view CLO reports. Please log in with a teacher/admin account."
          );
        } else {
          setError("Failed to load CLO scores for this course.");
        }
      } finally {
        setLoadingClo(false);
      }
    })();
  }, [selectedCourseId]);

  // ─────────────────────────────────────────────
  // 3) Derived data
  // ─────────────────────────────────────────────
  const selectedCourse = useMemo(
    () =>
      courses.find((c) => String(c._id) === String(selectedCourseId)) || null,
    [courses, selectedCourseId]
  );

  const cloOptions = useMemo(() => {
    const clos = cloData?.clos || [];
    const sorted = [...clos].sort((a, b) => {
      const ka = cloOrderKey(a);
      const kb = cloOrderKey(b);
      if (ka.num !== kb.num) return ka.num - kb.num;
      return ka.code.localeCompare(kb.code);
    });
    return sorted;
  }, [cloData]);

  const selectedCloMeta = useMemo(() => {
    if (!selectedCloId || !cloData?.clos) return null;
    return (
      cloData.clos.find((c) => String(c.cloId) === String(selectedCloId)) ||
      null
    );
  }, [cloData, selectedCloId]);

  const rowsForClo = useMemo(() => {
    if (!selectedCloId || !cloData?.rows) return [];
    return cloData.rows
      .filter((r) => String(r.cloId) === String(selectedCloId))
      .sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [cloData, selectedCloId]);

  const chartData = useMemo(
    () =>
      rowsForClo.map((r) => ({
        name: r.studentName || r.registrationNumber || "Student",
        registrationNumber: r.registrationNumber,
        score: typeof r.score === "number" ? r.score : 0,
      })),
    [rowsForClo]
  );

  const summary = useMemo(() => {
    if (!rowsForClo.length) return null;
    const values = rowsForClo
      .map((r) => r.score)
      .filter((v) => typeof v === "number");
    if (!values.length) return null;

    const count = values.length;
    const avg = values.reduce((sum, v) => sum + v, 0) / count;
    const min = Math.min(...values);
    const max = Math.max(...values);

    return {
      count,
      avg: Math.round(avg * 100) / 100,
      min: Math.round(min * 100) / 100,
      max: Math.round(max * 100) / 100,
    };
  }, [rowsForClo]);

  // ─────────────────────────────────────────────
  // 4) UI states
  // ─────────────────────────────────────────────
  if (loading) {
    return (
      <div className="text-sm text-gray-500">
        Loading CLO report…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!courses.length) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-5 text-sm text-gray-600">
        No courses assigned to you yet. CLO reports will appear once you are
        assigned to at least one course.
      </div>
    );
  }

  // ─────────────────────────────────────────────
  // 5) Main render
  // ─────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base md:text-lg font-semibold text-gray-900">
            CLO Score Report
          </h2>
          <p className="text-xs text-gray-500">
            View CLO-wise attainment for all students in your course.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs items-center">
          {/* Course dropdown */}
          <select
            className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary/60"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.code} — {c.title || c.description || "Course"}
              </option>
            ))}
          </select>

          {/* CLO dropdown */}
          <select
            className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary/60"
            value={selectedCloId}
            onChange={(e) => setSelectedCloId(e.target.value)}
            disabled={!cloOptions.length}
          >
            {cloOptions.length === 0 ? (
              <option value="">No CLOs found</option>
            ) : (
              cloOptions.map((clo) => (
                <option key={clo.cloId} value={clo.cloId}>
                  {clo.cloCode || clo.cloId} — {clo.description}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {loadingClo && (
        <div className="text-xs text-gray-400">Refreshing CLO scores…</div>
      )}

      {/* Chart card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              {selectedCloMeta
                ? `${selectedCloMeta.cloCode || selectedCloMeta.cloId} — ${
                    selectedCloMeta.description
                  }`
                : "CLO Score Distribution"}
            </h3>
            {selectedCourse && (
              <p className="text-[11px] text-gray-500">
                {selectedCourse.code} •{" "}
                {selectedCourse.title ||
                  selectedCourse.description ||
                  "Course"}
              </p>
            )}
            {selectedCloMeta && (
              <p className="text-[11px] text-gray-400">
                Part: {selectedCloMeta.part || "N/A"} • Bloom:{" "}
                {selectedCloMeta.bloom || "N/A"}
              </p>
            )}
          </div>

          {summary && (
            <div className="flex flex-wrap gap-2 text-[11px] text-gray-600">
              <span className="rounded-full bg-gray-50 px-2 py-0.5">
                Students: <span className="font-semibold">{summary.count}</span>
              </span>
              <span className="rounded-full bg-gray-50 px-2 py-0.5">
                Avg Score:{" "}
                <span className="font-semibold">{summary.avg}%</span>
              </span>
              <span className="rounded-full bg-gray-50 px-2 py-0.5">
                Min: <span className="font-semibold">{summary.min}%</span>
              </span>
              <span className="rounded-full bg-gray-50 px-2 py-0.5">
                Max: <span className="font-semibold">{summary.max}%</span>
              </span>
            </div>
          )}
        </div>

        {rowsForClo.length === 0 ? (
          <div className="text-xs text-gray-500">
            No CLO scores available yet for this course/CLO.
          </div>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                barSize={24}
                barGap={8}
                barCategoryGap={30}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={50}
                  axisLine={{ stroke: "#E5E7EB" }}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  axisLine={{ stroke: "#E5E7EB" }}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  formatter={(value, name) => {
                    if (name === "score") {
                      return [`${value}%`, "CLO Score"];
                    }
                    return [value, name];
                  }}
                  labelFormatter={(label) => `Student: ${label}`}
                  contentStyle={{
                    backgroundColor: "#f9fafb",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    boxShadow:
                      "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="score"
                  name="CLO Score"
                  radius={[6, 6, 0, 0]}
                  fill="#16A34A" // solid green for CLO attainment
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-x-auto shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 text-xs">
          <thead className="bg-gray-50">
            <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-gray-900">
              <th className="px-3 py-2">Student Name</th>
              <th className="px-3 py-2">Registration No.</th>
              <th className="px-3 py-2">CLO</th>
              <th className="px-3 py-2">Part</th>
              <th className="px-3 py-2">CLO Score (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {rowsForClo.map((row) => (
              <tr key={`${row.studentId}-${row.cloId}`}>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.studentName}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.registrationNumber}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.cloCode || row.cloId}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.part || "-"}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {typeof row.score === "number" ? `${row.score}%` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
