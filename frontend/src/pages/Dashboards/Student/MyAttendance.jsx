// MyAttendance.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

export default function MyAttendance({ courseId, course }) {
  const [data, setData] = useState(null); // { summary, records }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courseId) return;

    const fetchAttendance = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(
          `/api/students/me/courses/${courseId}/attendance`
        );
        setData(res.data.data || null);
      } catch (err) {
        console.error("Failed to load attendance", err);
        setError("Failed to load attendance.");
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [courseId]);

  if (!courseId) return null;

  if (loading) {
    return (
      <div className="text-sm text-gray-500">
        Loading attendance…
      </div>
    );
  }

  if (error) {
    return <div className="text-sm text-red-500">{error}</div>;
  }

  if (!data) {
    return (
      <div className="text-sm text-gray-500">
        No attendance data available.
      </div>
    );
  }

  const { summary, records } = data;

  const present = summary?.present ?? 0;
  const absent = summary?.absent ?? 0;

  const chartData = [
    { name: "Present", value: present },
    { name: "Absent", value: absent },
  ];

  const COLORS = ["#22c55e", "#ef4444"]; // Present = green, Absent = red

  return (
    <div className="space-y-4">
      {/* Summary + Chart */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg md:text-xl font-semibold text-gray-900">
              Attendance Summary
            </h2>
            <p className="text-xs text-gray-500">
              {course?.code} {course?.description || course?.title}
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Donut chart */}
          <div
            id={`attendance-chart-${courseId}`}
            className="h-52"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={2}
                  animationBegin={0}
                  animationDuration={800}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                      stroke="white"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} classes`, "Count"]}
                  contentStyle={{
                    backgroundColor: "#f9fafb",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={24}
                  iconType="circle"
                  wrapperStyle={{ fontSize: "12px", color: "#6b7280" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Metric chips */}
          <div className="grid gap-3 text-center text-sm sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
            <SummaryChip
              label="Total Classes"
              value={summary?.totalClasses ?? 0}
            />
            <SummaryChip
              label="Present"
              value={present}
              tone="success"
            />
            <SummaryChip
              label="Absent"
              value={absent}
              tone="danger"
            />
          </div>
        </div>
      </div>

      {/* Records table */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
        <h3 className="mb-4 text-sm font-semibold text-gray-900">
          Daily Records
        </h3>

        {records?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 text-xs uppercase text-gray-400">
                <tr>
                  <th className="py-2 text-left">Date</th>
                  <th className="py-2 text-left">Status</th>
                  <th className="py-2 text-left">Note</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, idx) => {
                  const date = r.date
                    ? new Date(r.date).toLocaleDateString()
                    : "-";
                  const statusLabel =
                    r.status?.charAt(0).toUpperCase() + r.status?.slice(1);

                  return (
                    <tr
                      key={idx}
                      className="border-b last:border-0 border-gray-100 odd:bg-gray-50/60"
                    >
                      <td className="py-2 pr-4 whitespace-nowrap text-gray-700">
                        {date}
                      </td>
                      <td className="py-2 pr-4">
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                          {statusLabel || "-"}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-gray-500">
                        {r.note || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-sm text-gray-500">
            No attendance records found.
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryChip({ label, value, tone = "neutral" }) {
  const classesByTone = {
    neutral: "bg-gray-50 text-gray-700",
    success: "bg-emerald-50 text-emerald-700",
    danger: "bg-red-50 text-red-700",
  };
  const toneClasses = classesByTone[tone] || classesByTone.neutral;

  return (
    <div className={`rounded-xl px-3 py-3 ${toneClasses}`}>
      <div className="text-[11px] uppercase tracking-wide text-gray-400">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}
