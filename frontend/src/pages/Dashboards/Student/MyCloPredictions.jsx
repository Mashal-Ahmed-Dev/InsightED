// // MyCloPredictions.jsx
// import { useEffect, useState } from "react";
// import axios from "axios";
// import {
//   ResponsiveContainer,
//   BarChart,
//   Bar,
//   XAxis,
//   YAxis,
//   CartesianGrid,
//   Tooltip,
// } from "recharts";

// function riskBadgeClasses(riskLevel) {
//   switch (riskLevel) {
//     case "high":
//     case "critical":
//       return "bg-red-100 text-red-700 border border-red-200";
//     case "medium":
//       return "bg-amber-100 text-amber-700 border border-amber-200";
//     case "low":
//       return "bg-emerald-100 text-emerald-700 border border-emerald-200";
//     default:
//       return "bg-gray-100 text-gray-700 border border-gray-200";
//   }
// }

// // Helper to order CLOs as CLO-1, CLO-2, CLO-3...
// function cloOrderKey(item) {
//   const idStr = item.cloCode || item.cloId || "";
//   const match = idStr.match(/\d+/);
//   if (!match) return Number.MAX_SAFE_INTEGER;
//   return parseInt(match[0], 10);
// }

// export default function MyCloPredictions({ courseId, course }) {
//   const [data, setData] = useState(null); // { courseId, clos, summary }
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     if (!courseId) return;

//     const fetchPredictions = async () => {
//       setLoading(true);
//       setError("");
//       try {
//         const res = await axios.get(
//           `/api/students/me/courses/${courseId}/predictions`
//         );
//         setData(res.data.data || null);
//       } catch (err) {
//         console.error("Failed to load CLO predictions", err);
//         setError("Failed to load prediction report.");
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchPredictions();
//   }, [courseId]);

//   // ---------- Derived values (no hooks) ----------
//   const closRaw = data?.clos || [];
//   const summary = data?.summary || {};

//   // sort CLOs: CLO-1, CLO-2, CLO-3...
//   const clos = [...closRaw].sort(
//     (a, b) => cloOrderKey(a) - cloOrderKey(b)
//   );

//   const hasAnyPrediction =
//     summary.hasAnyPrediction ??
//     clos.some(
//       (c) =>
//         c.mlPrediction &&
//         typeof c.mlPrediction.probability === "number" &&
//         !Number.isNaN(c.mlPrediction.probability)
//     );

//   const chartData = clos
//     .filter(
//       (c) =>
//         c.mlPrediction &&
//         typeof c.mlPrediction.probability === "number" &&
//         !Number.isNaN(c.mlPrediction.probability)
//     )
//     .map((c) => ({
//       cloCode: c.cloCode,
//       probabilityPct: Math.round(
//         (c.mlPrediction.probability || 0) * 100
//       ),
//       riskLevel: c.mlPrediction.riskLevel || "unknown",
//     }));

//   const code = course?.code || "Course";
//   const name = course?.description || course?.title || "";

//   // ---------- Early returns (after all hooks/derived values) ----------

//   if (!courseId) return null;

//   if (loading) {
//     return (
//       <div className="text-sm text-gray-500">
//         Loading CLO predictions…
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
//         {error}
//       </div>
//     );
//   }

//   // No predictions at all
//   if (!hasAnyPrediction) {
//     return (
//       <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
//         <div className="mb-4 flex items-center justify-between gap-2">
//           <div>
//             <h2 className="text-lg md:text-xl font-semibold text-gray-900">
//               CLO Predictions & Interventions
//             </h2>
//             <p className="text-xs text-gray-500">
//               {code} {name}
//             </p>
//           </div>
//         </div>

//         <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-sm text-gray-600">
//           <p className="font-medium text-gray-800">
//             No predictions available yet.
//           </p>
//           <p className="mt-1">
//             Predictions will start to appear once marks are added for at least
//             one assessment that is mapped to a CLO in this course.
//           </p>
//         </div>
//       </div>
//     );
//   }

//   // ---------- Main content when predictions exist ----------
//   return (
//     <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
//       <div className="mb-4 flex items-center justify-between gap-2">
//         <div>
//           <h2 className="text-lg md:text-xl font-semibold text-gray-900">
//             CLO Predictions & Interventions
//           </h2>
//           <p className="text-xs text-gray-500">
//             {code} {name}
//           </p>
//         </div>
//         <div className="flex flex-wrap gap-2 text-xs">
//           {summary.totalWithPrediction != null && (
//             <div className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-indigo-700">
//               Predictions for {summary.totalWithPrediction} of{" "}
//               {summary.totalClos ?? summary.totalWithPrediction} CLOs
//             </div>
//           )}
//           {summary.avgProbability != null && (
//             <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-slate-700">
//               Avg. predicted achievement:{" "}
//               {Math.round(summary.avgProbability * 100)}%
//             </div>
//           )}
//         </div>
//       </div>

//       <div className="grid gap-6 md:grid-cols-2">
//         {/* Chart */}
//         <div
//           id={`predictions-chart-${courseId}`}
//           className="h-56"
//         >
//           <ResponsiveContainer width="100%" height="100%">
//             <BarChart
//               data={chartData}
//               barSize={24}    // fixed bar width
//               barGap={8}
//               barCategoryGap={30}
//             >
//               <CartesianGrid strokeDasharray="3 3" vertical={false} />
//               <XAxis
//                 dataKey="cloCode"
//                 tick={{ fontSize: 11 }}
//                 axisLine={{ stroke: "#E5E7EB" }}
//               />
//               <YAxis
//                 tick={{ fontSize: 11 }}
//                 axisLine={{ stroke: "#E5E7EB" }}
//                 tickFormatter={(v) => `${v}%`}
//                 domain={[0, 100]}
//               />
//               <Tooltip
//                 formatter={(value, name) => {
//                   if (name === "probabilityPct") {
//                     return [`${value}%`, "Predicted chance"];
//                   }
//                   return [value, name];
//                 }}
//                 labelFormatter={(label) => `CLO: ${label}`}
//                 contentStyle={{
//                   backgroundColor: "#f9fafb",
//                   border: "1px solid #e5e7eb",
//                   borderRadius: "8px",
//                   boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
//                   fontSize: "12px",
//                 }}
//               />
//               <Bar
//                 dataKey="probabilityPct"
//                 name="Predicted chance"
//                 radius={[6, 6, 0, 0]}
//                 fill="#4F46E5" // 🔹 solid color
//               />
//             </BarChart>
//           </ResponsiveContainer>
//         </div>

//         {/* Only Risk Legend (interpretation block removed) */}
//         <div className="grid gap-3 text-sm md:grid-cols-1 lg:grid-cols-1">
//           <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 space-y-1 text-xs text-gray-600">
//             <div className="text-[11px] uppercase tracking-wide text-gray-400">
//               Risk Legend
//             </div>
//             <p>
//               <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-1"></span>
//               Low risk: high probability of achieving the CLO.
//             </p>
//             <p>
//               <span className="inline-block h-2 w-2 rounded-full bg-amber-500 mr-1"></span>
//               Medium risk: monitor and strengthen weak areas.
//             </p>
//             <p>
//               <span className="inline-block h-2 w-2 rounded-full bg-red-500 mr-1"></span>
//               High / critical risk: needs immediate attention and interventions.
//             </p>
//           </div>
//         </div>
//       </div>

//       {/* Detailed table of CLO-level predictions + interventions */}
//       <div className="mt-6">
//         <h3 className="text-sm font-semibold text-gray-800 mb-2">
//           Detailed CLO Predictions & Suggested Actions
//         </h3>
//         <div className="overflow-x-auto rounded-xl border border-gray-200">
//           <table className="min-w-full divide-y divide-gray-200 text-xs">
//             <thead className="bg-gray-50">
//               <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-black">
//                 {/* 🔹 heading text set to black */}
//                 <th className="px-3 py-2">CLO</th>
//                 <th className="px-3 py-2">Prediction</th>
//                 <th className="px-3 py-2">Explanation</th>
//                 <th className="px-3 py-2">Interventions</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-gray-100 bg-white">
//               {clos.map((c) => {
//                 const ml = c.mlPrediction;
//                 const hasPred =
//                   ml &&
//                   typeof ml.probability === "number" &&
//                   !Number.isNaN(ml.probability);

//                 const probPct = hasPred
//                   ? Math.round((ml.probability || 0) * 100)
//                   : null;

//                 const topContrib =
//                   ml?.explanation?.topContributions || [];

//                 const interventions = ml?.interventions || [];

//                 return (
//                   <tr key={c.cloId || c.cloCode}>
//                     <td className="px-3 py-3 align-top">
//                       <div className="font-semibold text-gray-900">
//                         {c.cloCode}
//                       </div>
//                       <div className="mt-0.5 text-[11px] text-gray-600">
//                         {c.description}
//                       </div>
//                     </td>

//                     <td className="px-3 py-3 align-top">
//                       {hasPred ? (
//                         <div className="space-y-1">
//                           <div className="text-sm font-semibold text-gray-900">
//                             {probPct}% chance
//                           </div>
//                           <span
//                             className={
//                               "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium " +
//                               riskBadgeClasses(ml.riskLevel)
//                             }
//                           >
//                             {ml.riskLevel
//                               ? ml.riskLevel.toUpperCase()
//                               : "UNKNOWN"}
//                           </span>
//                           {ml.recommendation && (
//                             <p className="mt-1 text-[11px] text-gray-600">
//                               {ml.recommendation}
//                             </p>
//                           )}
//                         </div>
//                       ) : (
//                         <span className="text-[11px] text-gray-500">
//                           No prediction available for this CLO yet.
//                         </span>
//                       )}
//                     </td>

//                     <td className="px-3 py-3 align-top">
//                       {topContrib.length > 0 ? (
//                         <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-600">
//                           {topContrib.slice(0, 3).map((f, idx) => (
//                             <li key={idx}>
//                               <span className="font-medium">
//                                 {f.feature}
//                               </span>
//                               {f.effectDescription
//                                 ? ` — ${f.effectDescription}`
//                                 : ""}
//                             </li>
//                           ))}
//                         </ul>
//                       ) : ml?.explanation?.reasoningText ? (
//                         <p className="text-[11px] text-gray-600">
//                           {ml.explanation.reasoningText}
//                         </p>
//                       ) : (
//                         <span className="text-[11px] text-gray-500">
//                           No explanation available.
//                         </span>
//                       )}
//                     </td>

//                     <td className="px-3 py-3 align-top">
//                       {interventions && interventions.length > 0 ? (
//                         <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-600">
//                           {interventions.map((iv, idx) => (
//                             <li key={idx}>
//                               <span className="font-semibold">
//                                 {iv.issueTag}:{" "}
//                               </span>
//                               {iv.actions?.join("; ")}
//                             </li>
//                           ))}
//                         </ul>
//                       ) : (
//                         <span className="text-[11px] text-gray-500">
//                           No specific interventions suggested yet.
//                         </span>
//                       )}
//                     </td>
//                   </tr>
//                 );
//               })}
//             </tbody>
//           </table>
//         </div>
//       </div>
//     </div>
//   );
// }
// MyCloPredictions.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

function riskBadgeClasses(riskLevel) {
  switch (riskLevel) {
    case "high":
    case "critical":
      return "bg-red-100 text-red-700 border border-red-200";
    case "medium":
      return "bg-amber-100 text-amber-700 border border-amber-200";
    case "low":
      return "bg-emerald-100 text-emerald-700 border border-emerald-200";
    default:
      return "bg-gray-100 text-gray-700 border border-gray-200";
  }
}

// Helper to order CLOs as CLO-1, CLO-2, CLO-3...
function cloOrderKey(item) {
  const idStr = item.cloCode || item.cloId || "";
  const match = idStr.match(/\d+/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return parseInt(match[0], 10);
}

export default function MyCloPredictions({ courseId, course }) {
  const [data, setData] = useState(null); // { courseId, clos, summary }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courseId) return;

    const fetchPredictions = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(
          `/api/students/me/courses/${courseId}/predictions`
        );
        setData(res.data.data || null);
      } catch (err) {
        console.error("Failed to load CLO predictions", err);
        setError("Failed to load prediction report.");
      } finally {
        setLoading(false);
      }
    };

    fetchPredictions();
  }, [courseId]);

  // ---------- Derived values (no hooks) ----------
  const closRaw = data?.clos || [];
  const summary = data?.summary || {};

  // sort CLOs: CLO-1, CLO-2, CLO-3...
  const clos = [...closRaw].sort((a, b) => cloOrderKey(a) - cloOrderKey(b));

  const hasAnyPrediction =
    summary.hasAnyPrediction ??
    clos.some(
      (c) =>
        c.mlPrediction &&
        typeof c.mlPrediction.probability === "number" &&
        !Number.isNaN(c.mlPrediction.probability)
    );

  const chartData = clos
    .filter(
      (c) =>
        c.mlPrediction &&
        typeof c.mlPrediction.probability === "number" &&
        !Number.isNaN(c.mlPrediction.probability)
    )
    .map((c) => ({
      cloCode: c.cloCode,
      probabilityPct: Math.round((c.mlPrediction.probability || 0) * 100),
      riskLevel: c.mlPrediction.riskLevel || "unknown",
    }));

  const code = course?.code || "Course";
  const name = course?.description || course?.title || "";

  // ---------- Early returns (after all hooks/derived values) ----------

  if (!courseId) return null;

  if (loading) {
    return (
      <div className="text-sm text-gray-500">
        Loading CLO predictions…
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

  // No predictions at all
  if (!hasAnyPrediction) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg md:text-xl font-semibold text-gray-900">
              CLO Predictions & Interventions
            </h2>
            <p className="text-xs text-gray-500">
              {code} {name}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-sm text-gray-600">
          <p className="font-medium text-gray-800">
            No predictions available yet.
          </p>
          <p className="mt-1">
            Predictions will start to appear once marks are added for at least
            one assessment that is mapped to a CLO in this course.
          </p>
        </div>
      </div>
    );
  }

  // ---------- Main content when predictions exist ----------
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg md:text-xl font-semibold text-gray-900">
            CLO Predictions & Interventions
          </h2>
          <p className="text-xs text-gray-500">
            {code} {name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {summary.totalWithPrediction != null && (
            <div className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-indigo-700">
              Predictions for {summary.totalWithPrediction} of{" "}
              {summary.totalClos ?? summary.totalWithPrediction} CLOs
            </div>
          )}
          {summary.avgProbability != null && (
            <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-slate-700">
              Avg. predicted achievement:{" "}
              {Math.round(summary.avgProbability * 100)}%
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Chart */}
        <div id={`predictions-chart-${courseId}`} className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              barSize={24} // fixed bar width
              barGap={8}
              barCategoryGap={30}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="cloCode"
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
                  if (name === "probabilityPct") {
                    return [`${value}%`, "Predicted chance"];
                  }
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
              <Bar
                dataKey="probabilityPct"
                name="Predicted chance"
                radius={[6, 6, 0, 0]}
                fill="#4F46E5" // 🔹 solid color
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Only Risk Legend (interpretation block removed) */}
        <div className="grid gap-3 text-sm md:grid-cols-1 lg:grid-cols-1">
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 space-y-1 text-xs text-gray-600">
            <div className="text-[11px] uppercase tracking-wide text-gray-400">
              Risk Legend
            </div>
            <p>
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-1"></span>
              Low risk: high probability of achieving the CLO.
            </p>
            <p>
              <span className="inline-block h-2 w-2 rounded-full bg-amber-500 mr-1"></span>
              Medium risk: monitor and strengthen weak areas.
            </p>
            <p>
              <span className="inline-block h-2 w-2 rounded-full bg-red-500 mr-1"></span>
              High / critical risk: needs immediate attention and interventions.
            </p>
          </div>
        </div>
      </div>

      {/* Detailed table of CLO-level predictions + interventions */}
      <div className="mt-6">
        <h3 className="text-sm font-semibold text-gray-800 mb-2">
          Detailed CLO Predictions & Suggested Actions
        </h3>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-black">
                {/* 🔹 heading text set to black */}
                <th className="px-3 py-2">CLO</th>
                <th className="px-3 py-2">Prediction</th>
                <th className="px-3 py-2">Explanation</th>
                <th className="px-3 py-2">ML Interventions</th>
                {/* ✅ NEW: teacher column */}
                <th className="px-3 py-2">Assigned Interventions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {clos.map((c) => {
                const ml = c.mlPrediction;
                const hasPred =
                  ml &&
                  typeof ml.probability === "number" &&
                  !Number.isNaN(ml.probability);

                const probPct = hasPred
                  ? Math.round((ml.probability || 0) * 100)
                  : null;

                const topContrib = ml?.explanation?.topContributions || [];
                const interventions = ml?.interventions || [];
                const teacherInterventions = c.teacherInterventions || [];

                return (
                  <tr key={c.cloId || c.cloCode}>
                    <td className="px-3 py-3 align-top">
                      <div className="font-semibold text-gray-900">
                        {c.cloCode}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-600">
                        {c.description}
                      </div>
                    </td>

                    <td className="px-3 py-3 align-top">
                      {hasPred ? (
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-gray-900">
                            {probPct}% chance
                          </div>
                          <span
                            className={
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium " +
                              riskBadgeClasses(ml.riskLevel)
                            }
                          >
                            {ml.riskLevel
                              ? ml.riskLevel.toUpperCase()
                              : "UNKNOWN"}
                          </span>
                          {ml.recommendation && (
                            <p className="mt-1 text-[11px] text-gray-600">
                              {ml.recommendation}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-500">
                          No prediction available for this CLO yet.
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3 align-top">
                      {topContrib.length > 0 ? (
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-600">
                          {topContrib.slice(0, 3).map((f, idx) => (
                            <li key={idx}>
                              <span className="font-medium">
                                {f.feature}
                              </span>
                              {f.effectDescription
                                ? ` — ${f.effectDescription}`
                                : ""}
                            </li>
                          ))}
                        </ul>
                      ) : ml?.explanation?.reasoningText ? (
                        <p className="text-[11px] text-gray-600">
                          {ml.explanation.reasoningText}
                        </p>
                      ) : (
                        <span className="text-[11px] text-gray-500">
                          No explanation available.
                        </span>
                      )}
                    </td>

                    {/* ML Interventions */}
                    <td className="px-3 py-3 align-top">
                      {interventions && interventions.length > 0 ? (
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-600">
                          {interventions.map((iv, idx) => (
                            <li key={idx}>
                              <span className="font-semibold">
                                {iv.issueTag}:{" "}
                              </span>
                              {iv.actions?.join("; ")}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-[11px] text-gray-500">
                          No specific interventions suggested yet.
                        </span>
                      )}
                    </td>

                    {/* ✅ Teacher-assigned Interventions */}
                    <td className="px-3 py-3 align-top">
                      {teacherInterventions.length > 0 ? (
                        <ul className="space-y-0.5 text-[11px] text-gray-600">
                          {teacherInterventions.map((txt, idx) => (
                            <li key={idx}>• {txt}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-[11px] text-gray-500">
                          No intervention assigned by teacher.
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
