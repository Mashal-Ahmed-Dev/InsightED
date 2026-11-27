import { useEffect, useMemo, useState } from "react";
import http from "../../../api/http";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

// Helper to order CLO codes: CLO-1, CLO-2, ...
function cloOrderKey(code) {
  const str = code || "";
  const match = str.match(/\d+/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return parseInt(match[0], 10);
}

export default function CloWiseReport() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");

  const [enrollments, setEnrollments] = useState([]);
  const [cloScores, setCloScores] = useState([]);

  const [selectedCloCode, setSelectedCloCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingCloScores, setLoadingCloScores] = useState(false);
  const [error, setError] = useState("");
  const [allClos, setAllClos] = useState([]);

  // Initial load: teacher courses + enrollments
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");

        const [coursesRes, enrollRes] = await Promise.all([
          http.get("/teachers/me/courses", { params: { category: "All" } }),
          http.get("/enrollments/with-student"),
        ]);

        const courseList = coursesRes.data?.data || [];
        setCourses(courseList);
        if (courseList.length) {
          setSelectedCourseId(courseList[0]._id);
        }

        const enrollList = enrollRes.data?.data || [];
        setEnrollments(enrollList);
      } catch (err) {
        console.error("Failed to load CLO-wise report base data", err);
        if (err?.response?.status === 403) {
          setError(
            "You are not authorized to view this CLO-wise report. Please log in with a teacher/admin account."
          );
        } else {
          setError("Failed to load courses or enrollments.");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Fetch CLOs definition when course changes
  useEffect(() => {
    if (!selectedCourseId) {
      setAllClos([]);
      return;
    }
    (async () => {
      try {
        const res = await http.get(`/courses/${selectedCourseId}/clos`);
        // Structure: { ok: true, data: { theoryClos: [], labClos: [] } }
        const data = res.data?.data || {};
        const theory = data.theoryClos || [];
        const lab = data.labClos || [];

        // Normalize
        const combined = [
          ...theory.map(c => ({ ...c, type: 'Theory', code: c.cloId })),
          ...lab.map(c => ({ ...c, type: 'Lab', code: c.cloId }))
        ];

        // Sort by number
        combined.sort((a, b) => cloOrderKey(a.code) - cloOrderKey(b.code));
        setAllClos(combined);
      } catch (err) {
        console.error("Failed to fetch course CLOs", err);
      }
    })();
  }, [selectedCourseId]);

  // Load CLO scores when selected course changes
  useEffect(() => {
    if (!selectedCourseId) {
      setCloScores([]);
      setSelectedCloCode("");
      return;
    }

    (async () => {
      try {
        setLoadingCloScores(true);
        setError("");

        // Use new dedicated route for OBEReport
        const res = await http.get(`/obe-graph/course/${selectedCourseId}`);

        const rows = res.data?.data || [];
        console.log("CLO Report Data:", rows);
        setCloScores(rows);

        const codes = Array.from(
          new Set(rows.map((r) => r.cloCode || r.cloId).filter(Boolean))
        ).sort((a, b) => cloOrderKey(a) - cloOrderKey(b));

        setSelectedCloCode((prev) =>
          prev && codes.includes(prev) ? prev : codes[0] || ""
        );
      } catch (err) {
        console.error("Failed to load CLO scores", err);
        const serverMsg = err.response?.data?.message || err.message || "Unknown error";
        setError(`Failed to load CLO scores: ${serverMsg}`);
      } finally {
        setLoadingCloScores(false);
      }
    })();
  }, [selectedCourseId]);

  // Derived: selected course
  const selectedCourse = useMemo(
    () =>
      courses.find((c) => String(c._id) === String(selectedCourseId)) || null,
    [courses, selectedCourseId]
  );

  // All CLO codes for dropdown
  const cloCodes = useMemo(() => {
    const codes = Array.from(
      new Set(cloScores.map((r) => r.cloCode || r.cloId).filter(Boolean))
    );
    codes.sort((a, b) => cloOrderKey(a) - cloOrderKey(b));
    return codes;
  }, [cloScores]);

  // Dropdown list: Use allClos if available, else fallback to scores
  const dropdownCloList = useMemo(() => {
    if (allClos.length > 0) return allClos.map(c => c.code);
    return cloCodes; // fallback from cloScores
  }, [allClos, cloCodes]);

  // Filter scores for selected CLO
  const scoresForClo = useMemo(() => {
    if (!selectedCloCode) return [];
    return cloScores.filter(
      (r) => (r.cloCode || r.cloId) === selectedCloCode
    );
  }, [cloScores, selectedCloCode]);

  // Join CLO rows with enrollments to add student name + reg no
  const joinedRows = useMemo(() => {
    if (!selectedCourseId || !scoresForClo.length) return [];

    const courseEnrollments = enrollments.filter(
      (e) =>
        String(e.courseId?._id || e.courseId) === String(selectedCourseId)
    );

    const studentMap = new Map(
      courseEnrollments
        .map((e) => {
          const user = e.studentId || {};
          const student = e.student || {};

          const userId = user._id ? String(user._id) : null;
          if (!userId) return null;

          const name = student.name || user.name || "Unnamed";
          const registrationNumber = student.registrationNumber || "";

          return [
            userId,
            {
              id: userId,
              name,
              registrationNumber,
            },
          ];
        })
        .filter(Boolean)
    );

    const rows = scoresForClo.map((r) => {
      const userIdKey = String(r.studentId);
      const student = studentMap.get(userIdKey) || {
        id: userIdKey,
        name: "Unknown student",
        registrationNumber: "",
      };

      const pct =
        typeof r.score === "number" && Number.isFinite(r.score)
          ? Math.round(r.score * 100) / 100
          : null;

      return {
        _id: `${r.studentId}-${r.cloCode || r.cloId}-${r.part || ""}`,
        studentId: userIdKey,
        studentName: student.name,
        studentRegNo: student.registrationNumber,
        cloId: r.cloId,
        cloCode: r.cloCode || r.cloId,
        part: r.part,
        score: pct,
      };
    });

    rows.sort((a, b) => a.studentName.localeCompare(b.studentName));
    return rows;
  }, [enrollments, selectedCourseId, scoresForClo]);

  const chartData = useMemo(
    () =>
      joinedRows.map((r) => ({
        name: r.studentName || r.studentRegNo || "Student",
        percent: r.score != null ? r.score : 0,
      })),
    [joinedRows]
  );

  const summary = useMemo(() => {
    if (!joinedRows.length) return null;
    const values = joinedRows
      .map((r) => r.score)
      .filter((v) => typeof v === "number");
    if (!values.length) return null;

    const count = values.length;
    const avg = values.reduce((sum, v) => sum + v, 0) / (count || 1);
    const min = Math.min(...values);
    const max = Math.max(...values);

    return {
      count,
      avg: Math.round(avg * 100) / 100,
      min,
      max,
    };
  }, [joinedRows]);

  const handleExportPdf = () => {
    if (!cloScores.length || !selectedCourse) return;

    const doc = new jsPDF();
    const courseCode = selectedCourse.code || "Course";
    const courseTitle = selectedCourse.title || selectedCourse.description || "";

    // 1. Organize CLOs into Theory and Lab
    // If we have allClos fetched, use that to categorize. 
    // Otherwise try to guess or put all in one bucket? 
    // Ideally we use allClos.
    // If allClos is empty (fetch failed), we fall back but we can't easily distinguish theory/lab without the fetch data unless we infer from 'part' in scores?
    // Let's rely on allClos for accurate categorization.

    let theoryCodes = [];
    let labCodes = [];

    if (allClos.length > 0) {
      theoryCodes = allClos.filter(c => c.type === 'Theory').map(c => c.code);
      labCodes = allClos.filter(c => c.type === 'Lab').map(c => c.code);
    } else {
      // Fallback: put everything in Theory or Generic
      // Or duplicate the "All CLOs" logic if fetch failed.
      // Let's try to infer from scores if possible, but scores only have 'part'.
      // 'part' might be 'Theory' or 'Lab'.
      const distinct = Array.from(new Set(cloScores.map(r => r.cloCode || r.cloId)));
      distinct.sort((a, b) => cloOrderKey(a) - cloOrderKey(b));
      theoryCodes = distinct; // Treat all as one group if definition missing
    }

    // Prepare Student Map
    const courseEnrollments = enrollments.filter(
      (e) => String(e.courseId?._id || e.courseId) === String(selectedCourseId)
    );
    // Student ID -> { name, regNo }
    const studentMap = new Map();
    courseEnrollments.forEach(e => {
      const user = e.studentId || {};
      const student = e.student || {};
      const uid = user._id ? String(user._id) : null;
      if (uid) {
        studentMap.set(uid, {
          name: student.name || user.name || "Unnamed",
          regNo: student.registrationNumber || ""
        });
      }
    });

    // Student ID -> CLO Code -> Score
    const scoreMap = new Map(); // Map<studentId, Map<cloCode, score>>
    cloScores.forEach(r => {
      const uid = String(r.studentId);
      const code = r.cloCode || r.cloId;
      const score = typeof r.score === 'number' ? r.score : null;

      if (!scoreMap.has(uid)) scoreMap.set(uid, new Map());
      scoreMap.get(uid).set(code, score);
    });

    // Create a sorted list of students for rows
    const students = Array.from(studentMap.entries()).map(([id, info]) => ({
      id, ...info
    }));
    students.sort((a, b) => a.name.localeCompare(b.name));

    // --- Build Columns for Single Table ---
    const headRow1 = [];
    const headRow2 = [];

    // 1. Student Info (Spans 2 columns: Name, Reg No)
    headRow1.push({
      content: 'Student Details',
      colSpan: 2,
      styles: { halign: 'center', fillColor: [100, 116, 139] }
    });
    headRow2.push('Student Name', 'Reg No');

    // 2. Theory CLOs
    if (theoryCodes.length > 0) {
      headRow1.push({
        content: 'Theory CLOs',
        colSpan: theoryCodes.length,
        styles: { halign: 'center', fillColor: [79, 70, 229] } // Indigo
      });
      theoryCodes.forEach(code => headRow2.push(code));
    }

    // 3. Lab CLOs
    if (labCodes.length > 0) {
      headRow1.push({
        content: 'Lab CLOs',
        colSpan: labCodes.length,
        styles: { halign: 'center', fillColor: [16, 185, 129] } // Emerald
      });
      labCodes.forEach(code => headRow2.push(code));
    }

    // --- Build Body Rows ---
    const body = students.map(stu => {
      const row = [stu.name, stu.regNo];

      // Theory Scores
      if (theoryCodes.length > 0) {
        theoryCodes.forEach(code => {
          const val = scoreMap.get(stu.id)?.get(code);
          row.push(val != null ? `${Math.round(val * 100) / 100}%` : "-");
        });
      }

      // Lab Scores
      if (labCodes.length > 0) {
        labCodes.forEach(code => {
          const val = scoreMap.get(stu.id)?.get(code);
          row.push(val != null ? `${Math.round(val * 100) / 100}%` : "-");
        });
      }

      return row;
    });

    // --- Generate PDF ---
    doc.setFontSize(18);
    doc.text("InsightEd - OBE Report", 14, 20);
    doc.setFontSize(12);
    doc.text(`Course: ${courseCode} - ${courseTitle}`, 14, 30);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 36);

    autoTable(doc, {
      startY: 42,
      head: [headRow1, headRow2],
      body: body,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { valign: 'middle' },
      // Note: specific fill colors for header cells are defined in the cell objects above
    });

    doc.save(`${courseCode}_Combined_CLO_Report.pdf`);
  };

  const handleExportCsv = () => {
    if (!joinedRows.length || !selectedCourse || !selectedCloCode) return;

    const courseCode = selectedCourse.code || "Course";
    const safeClo = selectedCloCode.replace(/\s+/g, "_");

    const header = [
      "Student Name",
      "Registration No.",
      "CLO Code",
      "Part",
      "CLO Score (%)",
    ].join(",");

    const lines = joinedRows.map((r) => {
      const fields = [
        r.studentName,
        r.studentRegNo,
        r.cloCode,
        r.part,
        r.score != null ? r.score : "",
      ];
      return fields
        .map((f) =>
          f == null
            ? ""
            : String(f).includes(",") || String(f).includes('"')
              ? `"${String(f).replace(/"/g, '""')}"`
              : String(f)
        )
        .join(",");
    });

    const csv = [header, ...lines].join("\n");
    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${courseCode}_${safeClo}_clo_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---------- Rendering ----------

  if (loading) {
    return (
      <div className="text-sm text-gray-500">
        Loading CLO-wise report…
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
        No courses assigned to you yet. CLO-wise reports will appear once you are
        assigned to at least one course.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base md:text-lg font-semibold text-gray-900">
            CLO-wise Report
          </h2>
          <p className="text-xs text-gray-500">
            Analyze student performance per CLO across your courses.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs items-center">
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

          <select
            className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary/60"
            value={selectedCloCode}
            onChange={(e) => setSelectedCloCode(e.target.value)}
            disabled={!cloCodes.length}
          >
            {dropdownCloList.length === 0 ? (
              <option value="">No CLO scores found</option>
            ) : (
              dropdownCloList.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))
            )}
          </select>

          <button
            onClick={handleExportPdf}
            disabled={!joinedRows.length}
            className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-50 transition"
          >
            Export PDF
          </button>


        </div>
      </div>

      {loadingCloScores && (
        <div className="text-xs text-gray-400">Refreshing CLO scores…</div>
      )}

      {/* Chart card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              {selectedCloCode || "CLO"} — Student-wise CLO Scores
            </h3>
            {selectedCourse && (
              <p className="text-[11px] text-gray-500">
                {selectedCourse.code} •{" "}
                {selectedCourse.title || selectedCourse.description || "Course"}
              </p>
            )}
          </div>
          {summary && (
            <div className="flex flex-wrap gap-2 text-[11px] text-gray-600">
              <span className="rounded-full bg-gray-50 px-2 py-0.5">
                Count: <span className="font-semibold">{summary.count}</span>
              </span>
              <span className="rounded-full bg-gray-50 px-2 py-0.5">
                Avg: <span className="font-semibold">{summary.avg}%</span>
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

        {joinedRows.length === 0 ? (
          <div className="text-xs text-gray-500">
            No CLO scores available for this selection yet.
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
                    if (name === "percent") {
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
                  dataKey="percent"
                  name="CLO Score"
                  radius={[6, 6, 0, 0]}
                  fill="#4F46E5"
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
            {joinedRows.map((row) => (
              <tr key={row._id}>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.studentName}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.studentRegNo}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.cloCode}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.part}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.score != null ? `${row.score}%` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
