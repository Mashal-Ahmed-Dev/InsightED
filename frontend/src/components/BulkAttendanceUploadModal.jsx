import { useState, useRef } from "react";
import {
    downloadAttendanceTemplate,
    bulkUploadAttendance,
} from "../api/attendanceApi";

const CLASS_TYPES = ["Theory", "Lab"];

export default function BulkAttendanceUploadModal({
    courseId,
    courseName,
    onClose,
    onSuccess,
}) {
    const [file, setFile] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);

    // Form fields
    const today = new Date().toISOString().slice(0, 10);
    const [dateStr, setDateStr] = useState(today);
    const [classType, setClassType] = useState("Theory");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [description, setDescription] = useState("");

    // Loading states
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [uploading, setUploading] = useState(false);

    // Feedback
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [warnings, setWarnings] = useState([]);

    // Download template
    const handleDownloadTemplate = async () => {
        setDownloadingTemplate(true);
        setError(null);
        try {
            const blob = await downloadAttendanceTemplate(courseId);
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "attendance_template.xlsx";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Download template error:", err);
            const message =
                err.response?.data?.message || "Failed to download template";
            setError(message);
        } finally {
            setDownloadingTemplate(false);
        }
    };

    // Handle file selection
    const handleFileChange = (e) => {
        const selectedFile = e.target.files?.[0];
        validateAndSetFile(selectedFile);
    };

    const validateAndSetFile = (selectedFile) => {
        setError(null);
        if (!selectedFile) return;

        // Validate file type
        if (!selectedFile.name.match(/\.(xlsx|xls)$/i)) {
            setError("Only Excel files are allowed (.xlsx, .xls)");
            return;
        }

        // Validate file size (max 5MB)
        if (selectedFile.size > 5 * 1024 * 1024) {
            setError("File size must be less than 5MB");
            return;
        }

        setFile(selectedFile);
    };

    // Drag and drop handlers
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const droppedFile = e.dataTransfer?.files?.[0];
        validateAndSetFile(droppedFile);
    };

    // Form validation
    const isFormValid = () => {
        return (
            file &&
            dateStr &&
            startTime &&
            endTime &&
            !uploading &&
            !downloadingTemplate
        );
    };

    // Upload file
    const handleUpload = async () => {
        if (!isFormValid()) return;

        // Validate time
        if (startTime >= endTime) {
            setError("End time must be later than start time");
            return;
        }

        setUploading(true);
        setError(null);
        setSuccess(null);
        setWarnings([]);

        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("courseId", courseId);
            formData.append("date", dateStr);
            formData.append("classType", classType);
            formData.append("startTime", startTime);
            formData.append("endTime", endTime);
            formData.append("description", description);

            const result = await bulkUploadAttendance(formData);

            if (result.ok) {
                setSuccess(
                    `Successfully uploaded attendance: ${result.data.totalProcessed} students (${result.data.presentCount} present, ${result.data.absentCount} absent)`
                );

                if (result.warnings?.length > 0) {
                    setWarnings(result.warnings);
                }

                // Auto-close after 2 seconds if no warnings
                if (!result.warnings?.length) {
                    setTimeout(() => {
                        onSuccess?.();
                        onClose();
                    }, 1500);
                }
            } else {
                setError(result.message || "Upload failed");
            }
        } catch (err) {
            console.error("Bulk upload error:", err);
            const message =
                err.response?.data?.message || "Failed to upload attendance";
            setError(message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-xl font-semibold text-slate-900">
                            Bulk Upload Attendance
                        </h2>
                        {courseName && (
                            <p className="text-sm text-slate-600 mt-0.5">{courseName}</p>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
                        disabled={uploading}
                    >
                        ×
                    </button>
                </div>

                {/* Content */}
                <div className="px-6 py-5 space-y-5">
                    {/* Step 1: Download Template */}
                    <div className="bg-slate-50 rounded-lg p-4">
                        <h3 className="font-medium text-slate-800 mb-2">
                            Step 1: Download Template
                        </h3>
                        <p className="text-sm text-slate-600 mb-3">
                            Download an Excel template with enrolled students, fill in the Status
                            column (present/absent), then upload.
                        </p>
                        <button
                            onClick={handleDownloadTemplate}
                            disabled={downloadingTemplate}
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                        >
                            {downloadingTemplate ? (
                                <>
                                    <span className="animate-spin">⟳</span> Downloading...
                                </>
                            ) : (
                                <>↓ Download Template</>
                            )}
                        </button>
                    </div>

                    {/* Step 2: Fill Details */}
                    <div>
                        <h3 className="font-medium text-slate-800 mb-3">
                            Step 2: Session Details
                        </h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {/* Date */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                                    Date *
                                </label>
                                <input
                                    type="date"
                                    value={dateStr}
                                    onChange={(e) => setDateStr(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            {/* Class Type */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                                    Class Type
                                </label>
                                <select
                                    value={classType}
                                    onChange={(e) => setClassType(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    {CLASS_TYPES.map((ct) => (
                                        <option key={ct} value={ct}>
                                            {ct}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Start Time */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                                    Start Time *
                                </label>
                                <input
                                    type="time"
                                    step="900"
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            {/* End Time */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                                    End Time *
                                </label>
                                <input
                                    type="time"
                                    step="900"
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>
                        </div>

                        {/* Description */}
                        <div className="mt-3">
                            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                                Description (Optional)
                            </label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Topics covered in this class..."
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    {/* Step 3: Upload File */}
                    <div>
                        <h3 className="font-medium text-slate-800 mb-3">
                            Step 3: Upload File
                        </h3>

                        {/* Drag & Drop Zone */}
                        <div
                            className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${dragActive
                                ? "border-indigo-500 bg-indigo-50"
                                : file
                                    ? "border-emerald-400 bg-emerald-50"
                                    : "border-slate-300 hover:border-slate-400"
                                }`}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={handleFileChange}
                                className="hidden"
                            />

                            {file ? (
                                <div className="text-emerald-700">
                                    <span className="text-2xl">✓</span>
                                    <p className="mt-1 font-medium">{file.name}</p>
                                    <p className="text-sm text-slate-500 mt-1">
                                        Click or drop to replace
                                    </p>
                                </div>
                            ) : (
                                <div className="text-slate-500">
                                    <span className="text-3xl">📄</span>
                                    <p className="mt-2 font-medium">
                                        Drag and drop Excel file here
                                    </p>
                                    <p className="text-sm">or click to browse</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                            <span className="font-medium">Error:</span>{" "}
                            {error.split("\n").map((line, i) => (
                                <span key={i}>
                                    {line}
                                    {i < error.split("\n").length - 1 && <br />}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Warnings */}
                    {warnings.length > 0 && (
                        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
                            <span className="font-medium">Warnings:</span>
                            <ul className="mt-1 list-disc list-inside">
                                {warnings.slice(0, 5).map((w, i) => (
                                    <li key={i}>{w}</li>
                                ))}
                                {warnings.length > 5 && (
                                    <li>...and {warnings.length - 5} more</li>
                                )}
                            </ul>
                        </div>
                    )}

                    {/* Success Message */}
                    {success && (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
                            <span className="font-medium">✓ Success:</span> {success}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
                    <button
                        onClick={onClose}
                        disabled={uploading}
                        className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 disabled:opacity-50"
                    >
                        {success ? "Close" : "Cancel"}
                    </button>

                    {!success && (
                        <button
                            onClick={handleUpload}
                            disabled={!isFormValid()}
                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                        >
                            {uploading ? (
                                <>
                                    <span className="animate-spin">⟳</span> Uploading...
                                </>
                            ) : (
                                <>↑ Upload Attendance</>
                            )}
                        </button>
                    )}

                    {success && warnings.length > 0 && (
                        <button
                            onClick={() => {
                                onSuccess?.();
                                onClose();
                            }}
                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 transition"
                        >
                            Done
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
