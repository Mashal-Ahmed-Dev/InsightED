// CourseDetail.jsx
import { useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  Target,
  Download,
  TrendingUp,
} from "lucide-react";
import axios from "axios";
import { pdf } from "@react-pdf/renderer";
import { useSelector } from "react-redux";

import MyAttendance from "./MyAttendance";
import MyMarks from "./MyMarks";
import MyObeReport from "./MyObeReport";
import MyCloPredictions from "./MyCloPredictions";
import StudentCourseReport from "./StudentCourseReport";

export default function CourseDetail({ course, onBack }) {
  const [activeTab, setActiveTab] = useState("marks");
  const [exporting, setExporting] = useState(false);
  const courseId = course?._id;

  // Get student info for the report
  const { name: studentName, userId: studentReg } = useSelector((state) => state.auth);

  const tabs = [
    { key: "attendance", label: "Attendance", icon: CalendarCheck },
    { key: "marks", label: "Marks", icon: BarChart3 },
    { key: "obe", label: "OBE Report", icon: Target },
    {
      key: "predictions",
      label: "CLO Predictions",
      icon: TrendingUp,
    },
  ];

  const code = course?.code || "Course";
  const name = course?.description || course?.title || "";
  const courseType = course?.courseType || "";

  const totalCH = course?.totalCreditHours;
  const theoryCH = course?.theoryCreditHours;
  const labCH = course?.labCreditHours;

  const creditHoursDisplay =
    totalCH !== undefined &&
      theoryCH !== undefined &&
      labCH !== undefined
      ? `${totalCH} (${theoryCH}, ${labCH})`
      : null;

  const renderTabContent = () => {
    const commonProps = { courseId, course };
    switch (activeTab) {
      case "attendance":
        return <MyAttendance {...commonProps} />;
      case "marks":
        return <MyMarks {...commonProps} />;
      case "obe":
        return <MyObeReport {...commonProps} />;
      case "predictions":
        return <MyCloPredictions {...commonProps} />;
      default:
        return <MyMarks {...commonProps} />;
    }
  };

  // 🔹 Generate a professional React-PDF report (No graphs)
  const handleExportPdf = async () => {
    if (!courseId) return;
    setExporting(true);

    try {
      // 1) Fetch all data needed for the report
      const [attRes, marksRes, obeRes, predRes] = await Promise.allSettled([
        axios.get(`/api/students/me/courses/${courseId}/attendance`),
        axios.get(`/api/students/me/courses/${courseId}/marks`),
        axios.get(`/api/students/me/courses/${courseId}/obe`),
        axios.get(`/api/students/me/courses/${courseId}/predictions`),
      ]);

      const attendance =
        attRes.status === "fulfilled" ? attRes.value.data.data : null;
      const marks =
        marksRes.status === "fulfilled" ? marksRes.value.data.data : null;
      const obe =
        obeRes.status === "fulfilled" ? obeRes.value.data.data : null;
      const predictions =
        predRes.status === "fulfilled" ? predRes.value.data.data : null;

      // 2) Use @react-pdf/renderer to generate the PDF
      const doc = (
        <StudentCourseReport
          course={course}
          attendance={attendance}
          marks={marks}
          obe={obe}
          predictions={predictions}
          studentName={studentName}
          studentId={studentReg}
        />
      );

      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `${code}_Student_Performance_Report.pdf`;
      a.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export PDF", err);
      alert("Failed to export PDF. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 bg-white">
      {/* Header */}
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="border-b bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={onBack}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-background/70 text-muted-foreground hover:bg-muted hover:text-foreground transition"
                aria-label="Back to courses"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="text-[11px] text-muted-foreground">
                Course Detail View
              </div>
            </div>

            {/* 🔹 Export PDF Button (React-PDF based) */}
            <button
              onClick={handleExportPdf}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Preparing..." : "Export PDF"}
            </button>
          </div>
        </div>

        <div className="px-4 py-4 md:px-5 md:py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* LEFT SIDE - Course Info */}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-primary">
                  {code}
                </span>

                {courseType && (
                  <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {courseType}
                  </span>
                )}
              </div>

              <h1 className="mt-1 text-[1.5rem] font-semibold leading-tight">
                {name}
              </h1>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {creditHoursDisplay && (
                  <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px]">
                    {creditHoursDisplay}
                  </span>
                )}
              </div>
            </div>

            <div className="hidden md:block w-10"></div>
          </div>

          {/* Tabs */}
          <div className="mt-4 flex gap-2 overflow-x-auto border-t pt-2">
            {tabs.map(({ key, label, icon: Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${isActive
                    ? "border-primary bg-primary/10 text-primary shadow-sm shadow-primary/20"
                    : "border-transparent bg-muted/60 text-muted-foreground hover:bg-muted hover:shadow-sm"
                    }`}
                  style={{ minHeight: "32px" }} // keep button size stable
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div>{renderTabContent()}</div>
    </div>
  );
}
