
import React, { useState, useRef } from "react";
import axios from "axios";
import { Download, Upload, FileSpreadsheet, X, CheckCircle, AlertCircle } from "lucide-react";

// You might export this configured axios instance from a shared file normally
const api = axios.create({ withCredentials: true, baseURL: "/api" });

export default function BulkMarksUploadModal({
    show,
    onClose,
    courseId,
    assessmentName,
    part,
    totalMarks,
    cloIds,
    onUploadSuccess
}) {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);
    const fileInputRef = useRef(null);

    if (!show) return null;

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        validateAndSetFile(selectedFile);
    };

    const validateAndSetFile = (selectedFile) => {
        setError(null);
        setSuccessMsg(null);
        setFile(null);

        if (!selectedFile) return;

        // Validate file type
        if (!selectedFile.name.match(/\.(xlsx|xls)$/i)) {
            setError("Only Excel files are allowed (.xlsx, .xls)");
            return;
        }

        setFile(selectedFile);
    };

    const handleDownloadTemplate = async () => {
        try {
            const params = { courseId, assessmentName };
            const res = await api.get("/assessment-scores/template", {
                params,
                responseType: "blob",
            });

            // Create download link
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement("a");
            link.href = url;
            const safeName = (assessmentName || "Assessment").replace(/[^a-z0-9]/gi, "_");
            link.download = `marks_template_${safeName}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error(e);
            setError("Failed to download template. Please try again.");
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError("Please select a file first.");
            return;
        }
        if (!courseId || !assessmentName) {
            setError("Missing course or assessment information.");
            return;
        }

        setUploading(true);
        setError(null);
        setSuccessMsg(null);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("courseId", courseId);
        formData.append("assessmentName", assessmentName);
        formData.append("part", part);
        formData.append("totalMarks", totalMarks);
        // cloIds can be an array, append mostly works but for better parsing let's JSON stringify?
        // backend handles JSON parse/split. JSON stringify is safest for complex arrays in FormData.
        formData.append("cloIds", JSON.stringify(cloIds));

        try {
            const { data } = await api.post("/assessment-scores/bulk-upload", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            if (data.ok) {
                setSuccessMsg(data.message || "Upload successful!");
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";

                if (onUploadSuccess) {
                    setTimeout(() => {
                        onUploadSuccess();
                        onClose();
                    }, 1500);
                }
            } else {
                setError(data.message || "Upload failed.");
            }
        } catch (e) {
            console.error(e);
            setError(e.response?.data?.message || "An error occurred during upload.");
        } finally {
            setUploading(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const droppedFile = e.dataTransfer.files[0];
        validateAndSetFile(droppedFile);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="flex items-center justify-between border-b px-6 py-4 bg-slate-50">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">
                            Bulk Upload Marks
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">
                            {assessmentName ? `Assessment: ${assessmentName}` : "Upload Excel Sheet"}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="rounded-full p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Step 1: Download Template */}
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-blue-800 mb-2">
                            <Download size={16} />
                            Step 1: Download Template
                        </h3>
                        <p className="text-xs text-blue-600 mb-3">
                            Download the Excel template with all enrolled students. Fill in the "Score" column.
                            (Optional: "TotalMarks" column if specific rows differ from global total).
                        </p>
                        <button
                            onClick={handleDownloadTemplate}
                            className="text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-md transition shadow-sm"
                        >
                            Download Template (.xlsx)
                        </button>
                    </div>

                    {/* Step 2: Upload File */}
                    <div>
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
                            <Upload size={16} />
                            Step 2: Upload Filled File
                        </h3>

                        <div
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-all ${file
                                    ? "border-emerald-500 bg-emerald-50"
                                    : "border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50"
                                }`}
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
                                    <FileSpreadsheet size={48} className="mx-auto mb-2" />
                                    <p className="text-sm font-medium break-all">{file.name}</p>
                                    <button
                                        onClick={() => {
                                            setFile(null);
                                            if (fileInputRef.current) fileInputRef.current.value = "";
                                        }}
                                        className="mt-2 text-xs font-medium text-red-600 hover:text-red-700 underline"
                                    >
                                        Remove file
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className="cursor-pointer"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <FileSpreadsheet size={48} className="mx-auto mb-2 text-slate-400" />
                                    <p className="mt-2 text-sm font-medium text-slate-600">
                                        Drag and drop Excel file here
                                    </p>
                                    <p className="text-xs text-slate-400">or click to browse</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Feedback Messages */}
                    {error && (
                        <div className="flex items-start gap-3 rounded-lg bg-red-50 p-3 text-red-700 border border-red-100">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            <div className="text-sm space-y-1 whitespace-pre-line">
                                <p className="font-semibold">Upload Failed</p>
                                {error}
                            </div>
                        </div>
                    )}

                    {successMsg && (
                        <div className="flex items-start gap-3 rounded-lg bg-emerald-50 p-3 text-emerald-700 border border-emerald-100 mr-2">
                            <CheckCircle size={18} className="mt-0.5 shrink-0" />
                            <div className="text-sm space-y-1">
                                <p className="font-semibold">Success!</p>
                                {successMsg}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 border-t bg-slate-50 px-6 py-4">
                    <button
                        onClick={onClose}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                        disabled={uploading}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={!file || uploading}
                        className={`rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm transition ${!file || uploading
                                ? "bg-slate-400 cursor-not-allowed"
                                : "bg-indigo-600 hover:bg-indigo-700"
                            }`}
                    >
                        {uploading ? "Uploading..." : "Upload & Save"}
                    </button>
                </div>
            </div>
        </div>
    );
}
