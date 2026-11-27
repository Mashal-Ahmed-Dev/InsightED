// MyMarks.jsx
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function MyMarks({ courseId, course }) {
  const [data, setData] = useState(null); // { summary, rows }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courseId) return;

    const fetchMarks = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(
          `/api/students/me/courses/${courseId}/marks`
        );
        setData(res.data.data || null);
      } catch (err) {
        console.error("Failed to load marks", err);
        setError("Failed to load marks.");
      } finally {
        setLoading(false);
      }
    };

    fetchMarks();
  }, [courseId]);

  // ---------- SAFE DERIVED VALUES (before returns) ----------
  const summary = data?.summary || null;
  const rowsRaw = Array.isArray(data?.rows) ? data.rows : [];

  const courseType = (course?.courseType || "").toLowerCase();

  const THEORY_ORDER = ["Quizzes", "Assignments", "Midterm", "Final"];
  const LAB_EXTRA = ["Lab Assignments", "Lab Midterm", "Lab Final"];

  const courseHasLab =
    courseType.includes("lab") ||
    rowsRaw.some(
      (r) =>
        (r.part || "").toLowerCase() === "lab" ||
        (r.componentName || "").toLowerCase().startsWith("lab")
    );

  const CATEGORY_ORDER = courseHasLab
    ? [...THEORY_ORDER, ...LAB_EXTRA, "Other"]
    : [...THEORY_ORDER, "Other"];

  const getCategory = (row) => {
    const name = (row.componentName || "").toLowerCase();
    const part = (row.part || "").toLowerCase();

    const isLab = part === "lab" || name.startsWith("lab");

    if (name.includes("quiz")) return "Quizzes";
    if (name.includes("assign")) return isLab ? "Lab Assignments" : "Assignments";
    if (name.includes("mid")) return isLab ? "Lab Midterm" : "Midterm";
    if (name.includes("final")) return isLab ? "Lab Final" : "Final";
    return "Other";
  };

  const orderedRows = useMemo(() => {
    const rowsCopy = rowsRaw.map((r) => ({
      ...r,
      __category: getCategory(r),
    }));

    rowsCopy.sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a.__category);
      const ib = CATEGORY_ORDER.indexOf(b.__category);
      const safeIa = ia === -1 ? CATEGORY_ORDER.length : ia;
      const safeIb = ib === -1 ? CATEGORY_ORDER.length : ib;
      if (safeIa !== safeIb) return safeIa - safeIb;

      const na = (a.componentName || "").toLowerCase();
      const nb = (b.componentName || "").toLowerCase();
      return na.localeCompare(nb);
    });

    return rowsCopy;
  }, [rowsRaw, CATEGORY_ORDER]);

  const chartData = orderedRows.map((r) => ({
    name: r.componentName || "Component",
    percent:
      typeof r.percent === "number" && !Number.isNaN(r.percent)
        ? r.percent
        : 0,
  }));

  const courseCode = course?.code || "Course";
  const courseName = course?.description || course?.title || "";

  // ---------- RETURNS AFTER HOOKS ----------
  if (!courseId) return null;

  if (loading) {
    return <div className="text-sm text-gray-500">Loading marks…</div>;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!data || orderedRows.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-5 text-sm text-gray-600">
        No marks recorded for this course yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header summary */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base md:text-lg font-semibold text-gray-900">
            Marks Overview
          </h2>
          <p className="text-xs text-gray-500">
            {courseCode} {courseName}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div
        id={`marks-chart-${courseId}`}
        className="h-52 w-full rounded-xl border border-gray-200 bg-white px-2 py-2"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11 }}
              interval={0}
              angle={-20}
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
                if (name === "percent") return [`${value}%`, "Percentage"];
                return [value, name];
              }}
              labelFormatter={(label) => `Component: ${label}`}
              contentStyle={{
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey="percent"
              radius={[6, 6, 0, 0]}
              fill="#6366F1"
              barSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-sm font-semibold uppercase tracking-wide text-gray-900">
              <th className="px-3 py-2">Component</th>
              <th className="px-3 py-2">Part</th>
              <th className="px-3 py-2">Score</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Percentage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {orderedRows.map((row, idx) => (
              <tr key={idx}>
                <td className="px-3 py-3 align-top text-sm text-gray-800">
                  {row.componentName || "-"}
                </td>
                <td className="px-3 py-3 align-top text-sm text-gray-800">
                  {row.part || "-"}
                </td>
                <td className="px-3 py-3 align-top text-sm text-gray-800">
                  {row.score ?? "-"}
                </td>
                <td className="px-3 py-3 align-top text-sm text-gray-800">
                  {row.maxScore ?? "-"}
                </td>
                <td className="px-3 py-3 align-top text-sm text-gray-800">
                  {row.percent != null ? `${row.percent}%` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
