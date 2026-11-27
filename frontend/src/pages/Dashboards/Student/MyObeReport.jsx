// MyObeReport.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";

const TARGET_THRESHOLD = 60; // 60% target line in the chart

export default function MyObeReport({ courseId, course }) {
  const [data, setData] = useState(null); // { courseId, clos, overallCoursePercent }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courseId) return;

    const fetchObe = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(
          `/api/students/me/courses/${courseId}/obe`
        );
        setData(res.data.data || null);
      } catch (err) {
        console.error("Failed to load OBE report", err);
        setError("Failed to load OBE report.");
      } finally {
        setLoading(false);
      }
    };

    fetchObe();
  }, [courseId]);

  if (!courseId) return null;

  if (loading) {
    return (
      <div className="text-sm text-gray-500">
        Loading OBE / CLO report…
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

  if (!data || !Array.isArray(data.clos) || data.clos.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-5 text-sm text-gray-600">
        No OBE / CLO attainment data available for this course yet.
      </div>
    );
  }

  const { clos, overallCoursePercent } = data;

  // Prepare chart data for Recharts
  const chartData = clos.map((clo) => ({
    cloLabel: clo.cloId || clo.cloCode || "CLO",
    attainment: clo.attainmentPercent ?? 0,
  }));

  const courseCode = course?.code || "Course";
  const courseName = course?.description || course?.title || "";

  return (
    <div className="space-y-4">
      {/* Header summary */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base md:text-lg font-semibold text-gray-900">
            OBE / CLO Attainment Overview
          </h2>
          <p className="text-xs text-gray-500">
            {courseCode} {courseName}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <div className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-indigo-700">
            Overall course attainment:{" "}
            {overallCoursePercent != null
              ? `${overallCoursePercent}%`
              : "No data"}
          </div>
          <div className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-gray-800">
            Target threshold: {TARGET_THRESHOLD}%
          </div>
        </div>
      </div>

      {/* Bar chart with target line */}
      <div
        id={`obe-chart-${courseId}`}
        className="h-64 w-full rounded-xl border border-gray-200 bg-white px-2 py-2"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="cloLabel"
              tick={{ fontSize: 11 }}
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
                if (name === "attainment") return [`${value}%`, "Attainment"];
                return [value, name];
              }}
              labelFormatter={(label) => `CLO: ${label}`}
              contentStyle={{
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                fontSize: "12px",
              }}
            />
            <Legend
              wrapperStyle={{
                fontSize: "11px",
              }}
            />
            {/* Wider bars */}
            <Bar
              dataKey="attainment"
              name="Attainment"
              radius={[6, 6, 0, 0]}
              fill="#6366F1"
              barSize={32}
            />
            {/* Target line at 60% */}
            <ReferenceLine
              y={TARGET_THRESHOLD}
              stroke="#EF4444"
              strokeDasharray="4 4"
              ifOverflow="clip"
              label={{
                value: "Target 60%",
                position: "right",
                fontSize: 10,
                fill: "#EF4444",
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed CLO list below chart */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-sm font-semibold uppercase tracking-wide text-gray-900">
              <th className="px-3 py-2">CLO</th>
              <th className="px-3 py-2">Bloom</th>
              <th className="px-3 py-2">Attainment</th>
              <th className="px-3 py-2">Mapped Assessments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {clos.map((clo) => {
              const att = clo.attainmentPercent;
              const assessmentsText = clo.assessments?.length
                ? clo.assessments.join(", ")
                : "No mapping";

              return (
                <tr key={clo.cloId || clo.cloCode}>
                  <td className="px-3 py-3 align-top">
                    <div className="font-semibold text-gray-900">
                      {clo.cloId || clo.cloCode}
                    </div>
                    {clo.description && (
                      <div className="mt-0.5 text-xs text-gray-700">
                        {clo.description}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 align-top text-sm text-gray-800">
                    {clo.bloom || "-"}
                  </td>
                  <td className="px-3 py-3 align-top text-sm text-gray-800">
                    {att != null ? `${att}%` : "No data"}
                  </td>
                  <td className="px-3 py-3 align-top text-sm text-gray-800">
                    {assessmentsText}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
