// MarksReport.jsx
import { useEffect, useMemo, useState } from "react";
import autoTable from "jspdf-autotable";
import jsPDF from "jspdf";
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

function percent(num, den) {
  if (!den || !Number.isFinite(num)) return null;
  return (num / den) * 100;
}

// Helper to order assessment names:
// 1) Quiz1, Quiz2...
// 2) Assignment1, Assignment2...
// 3) Midterm
// 4) Final
// 5) LabAssignment1, LabAssignment2...
// 6) LabMidterm
// 7) LabFinal
function assessmentOrderKey(name) {
  const raw = name || "";
  const lower = raw.toLowerCase();

  const numMatch = raw.match(/\d+/);
  const indexNum = numMatch ? parseInt(numMatch[0], 10) : 0;

  const isLab = lower.includes("lab");
  let category = 50; // default "other"

  if (!isLab && lower.includes("quiz")) {
    category = 1;
  } else if (!isLab && lower.includes("assign")) {
    category = 2;
  } else if (!isLab && lower.includes("mid")) {
    category = 3;
  } else if (!isLab && lower.includes("final")) {
    category = 4;
  } else if (isLab && lower.includes("assign")) {
    category = 5;
  } else if (isLab && lower.includes("mid")) {
    category = 6;
  } else if (isLab && lower.includes("final")) {
    category = 7;
  }

  return { category, indexNum, raw };
}

export default function MarksReport() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [scores, setScores] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedAssessment, setSelectedAssessment] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingScores, setLoadingScores] = useState(false);
  const [error, setError] = useState("");

  // Initial load: teacher courses + enrollments (with student info)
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
        console.error("Failed to load teacher reports base data", err);
        if (err?.response?.status === 403) {
          setError(
            "You are not authorized to view this marks report. Please log in with a teacher/admin account."
          );
        } else {
          setError("Failed to load courses or enrollments.");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Load scores when selected course changes
  useEffect(() => {
    if (!selectedCourseId) {
      setScores([]);
      setSelectedAssessment("");
      return;
    }

    (async () => {
      try {
        setLoadingScores(true);
        setError("");

        const res = await http.get("/assessment-scores", {
          params: { courseId: selectedCourseId },
        });

        const rows = res.data?.data || [];
        setScores(rows);

        const names = Array.from(
          new Set(rows.map((r) => r.assessmentName))
        ).sort((a, b) => {
          const ka = assessmentOrderKey(a);
          const kb = assessmentOrderKey(b);

          if (ka.category !== kb.category) return ka.category - kb.category;
          if (ka.indexNum !== kb.indexNum) return ka.indexNum - kb.indexNum;
          return ka.raw.localeCompare(kb.raw);
        });

        setSelectedAssessment((prev) =>
          prev && names.includes(prev) ? prev : names[0] || ""
        );
      } catch (err) {
        console.error("Failed to load assessment scores", err);
        setError("Failed to load assessment scores for this course.");
      } finally {
        setLoadingScores(false);
      }
    })();
  }, [selectedCourseId]);

  // Derived data
  const selectedCourse = useMemo(
    () =>
      courses.find((c) => String(c._id) === String(selectedCourseId)) || null,
    [courses, selectedCourseId]
  );

  const assessmentNames = useMemo(() => {
    const unique = Array.from(new Set(scores.map((r) => r.assessmentName)));
    unique.sort((a, b) => {
      const ka = assessmentOrderKey(a);
      const kb = assessmentOrderKey(b);

      if (ka.category !== kb.category) return ka.category - kb.category;
      if (ka.indexNum !== kb.indexNum) return ka.indexNum - kb.indexNum;
      return ka.raw.localeCompare(b.raw);
    });
    return unique;
  }, [scores]);

  const scoresForAssessment = useMemo(() => {
    if (!selectedAssessment) return [];
    return scores.filter((r) => r.assessmentName === selectedAssessment);
  }, [scores, selectedAssessment]);

  // Join: AssessmentScore.studentId (User _id) ↔ Enrollment.studentId (User) + Enrollment.student (Student)
  const joinedRows = useMemo(() => {
    if (!selectedCourseId || !scoresForAssessment.length) return [];

    // Filter enrollments for this course
    const courseEnrollments = enrollments.filter(
      (e) =>
        String(e.courseId?._id || e.courseId) === String(selectedCourseId)
    );

    // Map: User id -> { name, registrationNumber }
    const studentMap = new Map(
      courseEnrollments
        .map((e) => {
          const user = e.studentId || {}; // populated User
          const student = e.student || {}; // attached Student from backend

          const userId = user._id ? String(user._id) : null;
          if (!userId) return null;

          const name = student.name || user.name || "Unnamed";
          const registrationNumber = student.registrationNumber || "";

          return [
            userId,
            {
              id: userId,
              name,
              registrationNumber, // 👈 store as registrationNumber
            },
          ];
        })
        .filter(Boolean)
    );

    const rows = scoresForAssessment.map((r) => {
      const userIdKey = String(r.studentId); // AssessmentScore.studentId (User _id)
      const student = studentMap.get(userIdKey) || {
        id: userIdKey,
        name: "Unknown student",
        registrationNumber: "", // 👈 fallback also uses registrationNumber
      };

      const pct = percent(r.score, r.totalMarks);

      return {
        _id: r._id,
        studentId: userIdKey,
        studentName: student.name,
        studentRegNo: student.registrationNumber, // 👈 now matches the stored field
        assessmentName: r.assessmentName,
        score: r.score,
        totalMarks: r.totalMarks,
        part: r.part,
        cloIds: r.cloIds || [],
        percent: pct != null ? Math.round(pct * 100) / 100 : null,
      };
    });

    rows.sort((a, b) => a.studentName.localeCompare(b.studentName));
    return rows;
  }, [enrollments, selectedCourseId, scoresForAssessment]);

  const chartData = useMemo(
    () =>
      joinedRows.map((r) => ({
        name: r.studentName || r.studentRegNo || "Student",
        percent: r.percent != null ? r.percent : 0,
      })),
    [joinedRows]
  );

  const summary = useMemo(() => {
    if (!joinedRows.length) return null;
    const values = joinedRows
      .map((r) => r.percent)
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

  // Export CSV
  const handleExportCsv = () => {
    if (!joinedRows.length || !selectedCourse) return;

    const courseCode = selectedCourse.code || "Course";
    const safeAssessment = selectedAssessment || "Assessment";

    const header = [
      "Student Name",
      "Registration No.",
      "Assessment",
      "Score",
      "Total",
      "Percent",
      "Part",
      "CLOs",
    ].join(",");

    const lines = joinedRows.map((r) => {
      const cloText = (r.cloIds || []).join("|");
      const fields = [
        r.studentName,
        r.studentRegNo,
        r.assessmentName,
        r.score,
        r.totalMarks,
        r.percent != null ? r.percent : "",
        r.part,
        cloText,
      ];
      // Basic CSV escaping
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
    a.download = `${courseCode}_${safeAssessment}_marks_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export PDF
  const handleExportPdf = () => {
    if (!scores.length || !selectedCourse) return;

    const doc = new jsPDF('l'); // Landscape for better width fitting
    const courseCode = selectedCourse.code || "Course";
    const courseTitle = selectedCourse.title || selectedCourse.description || "";

    // 1. Identify all unique assessments and their parts
    const assessmentMap = new Map(); // Name -> { part, orderKey }
    scores.forEach(s => {
      if (!assessmentMap.has(s.assessmentName)) {
        assessmentMap.set(s.assessmentName, {
          part: s.part || "Theory", // Default to Theory if missing
          name: s.assessmentName
        });
      }
    });

    const allAssessments = Array.from(assessmentMap.values());
    allAssessments.sort((a, b) => {
      const ka = assessmentOrderKey(a.name);
      const kb = assessmentOrderKey(b.name);
      if (ka.category !== kb.category) return ka.category - kb.category;
      if (ka.indexNum !== kb.indexNum) return ka.indexNum - kb.indexNum;
      return ka.raw.localeCompare(kb.raw);
    });

    const theoryAssessments = allAssessments.filter(a => a.part === "Theory").map(a => a.name);
    const labAssessments = allAssessments.filter(a => a.part === "Lab").map(a => a.name);

    // 2. Build Student Map (using all enrollments for this course)
    const courseEnrollments = enrollments.filter(
      (e) => String(e.courseId?._id || e.courseId) === String(selectedCourseId)
    );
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

    // 3. Build Score Map: StudentID -> AssessmentName -> Score
    const scoreMap = new Map();
    scores.forEach(s => {
      const uid = String(s.studentId);
      if (!scoreMap.has(uid)) scoreMap.set(uid, new Map());
      scoreMap.get(uid).set(s.assessmentName, s.score);
    });

    // 4. Rows
    const students = Array.from(studentMap.entries()).map(([id, info]) => ({
      id, ...info
    }));
    students.sort((a, b) => a.name.localeCompare(b.name));

    const headRow1 = [];
    const headRow2 = [];

    // Student Info
    headRow1.push({ content: 'Student Details', colSpan: 2, styles: { halign: 'center', fillColor: [100, 116, 139] } });
    headRow2.push('Student Name', 'Reg No');

    // Theory
    if (theoryAssessments.length > 0) {
      headRow1.push({ content: 'Theory Assessments', colSpan: theoryAssessments.length, styles: { halign: 'center', fillColor: [79, 70, 229] } });
      theoryAssessments.forEach(name => headRow2.push(name));
    }

    // Lab
    if (labAssessments.length > 0) {
      headRow1.push({ content: 'Lab Assessments', colSpan: labAssessments.length, styles: { halign: 'center', fillColor: [16, 185, 129] } });
      labAssessments.forEach(name => headRow2.push(name));
    }

    const body = students.map(stu => {
      const row = [stu.name, stu.regNo];

      theoryAssessments.forEach(name => {
        const val = scoreMap.get(stu.id)?.get(name);
        row.push(val != null ? val : "-");
      });

      labAssessments.forEach(name => {
        const val = scoreMap.get(stu.id)?.get(name);
        row.push(val != null ? val : "-");
      });

      return row;
    });

    // 5. Generate
    doc.setFontSize(18);
    doc.text("InsightEd - Marks Report", 14, 20);
    doc.setFontSize(12);
    doc.text(`Course: ${courseCode} - ${courseTitle}`, 14, 30);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 36);

    autoTable(doc, {
      startY: 42,
      head: [headRow1, headRow2],
      body: body,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { valign: 'middle' }
    });

    doc.save(`${courseCode}_Marks_Report.pdf`);
  };

  // UI rendering

  if (loading) {
    return (
      <div className="text-sm text-gray-500">
        Loading marks report…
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
        No courses assigned to you yet. Marks reports will appear once you are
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
            Marks Report
          </h2>
          <p className="text-xs text-gray-500">
            Analyze student performance per assessment across your courses.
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
            value={selectedAssessment}
            onChange={(e) => setSelectedAssessment(e.target.value)}
            disabled={!assessmentNames.length}
          >
            {assessmentNames.length === 0 ? (
              <option value="">No assessments found</option>
            ) : (
              assessmentNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))
            )}
          </select>

          <button
            onClick={handleExportPdf}
            disabled={!scores.length}
            className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-50 transition"
          >
            Export PDF
          </button>

          <button
            onClick={handleExportCsv}
            disabled={!joinedRows.length}
            className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-50 transition"
          >
            Export current CSV
          </button>
        </div>
      </div>

      {/* Loading indicator for scores */}
      {loadingScores && (
        <div className="text-xs text-gray-400">Refreshing scores…</div>
      )}

      {/* Chart card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              {selectedAssessment || "Assessment"} — Student-wise Percentages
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
            No scores available for this assessment yet.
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
                      return [`${value}%`, "Percent"];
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
                  name="Percent"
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
              <th className="px-3 py-2">Score</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Percent</th>
              <th className="px-3 py-2">Part</th>
              <th className="px-3 py-2">CLOs</th>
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
                  {row.score}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.totalMarks}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.percent != null ? `${row.percent}%` : "-"}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.part}
                </td>
                <td className="px-3 py-2 align-top text-gray-800">
                  {row.cloIds && row.cloIds.length
                    ? row.cloIds.join(", ")
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
