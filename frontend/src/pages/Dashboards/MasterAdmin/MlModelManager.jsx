// // // import { useEffect, useState } from "react";
// // // import {
// // //     fetchModelInfo,
// // //     fetchModelVersions,
// // //     retrainModel,
// // //     reloadModel,
// // //     switchModelVersion,
// // //     previewTrainingCsv,
// // // } from "../../../api/mlAdminApi";

// // // export default function MlModelManager() {
// // //     const [info, setInfo] = useState(null);
// // //     const [versions, setVersions] = useState([]);
// // //     const [loading, setLoading] = useState(true);
// // //     const [retraining, setRetraining] = useState(false);
// // //     const [retrainResult, setRetrainResult] = useState(null);
// // //     const [switchingId, setSwitchingId] = useState(null);
// // //     const [reloadLoading, setReloadLoading] = useState(false);
// // //     const [error, setError] = useState("");

// // //     // State for retrain configuration
// // //     const [showRetrainPanel, setShowRetrainPanel] = useState(false);
// // //     const [trainingSource, setTrainingSource] = useState("existing"); // "existing" | "upload" | "db"
// // //     const [uploadFile, setUploadFile] = useState(null);

// // //     // Dataset preview state
// // //     const [datasetPreview, setDatasetPreview] = useState(null);
// // //     const [previewLoading, setPreviewLoading] = useState(false);
// // //     const [previewError, setPreviewError] = useState("");

// // //     const loadData = async () => {
// // //         try {
// // //             setLoading(true);
// // //             setError("");
// // //             const [infoRes, versionsRes] = await Promise.all([
// // //                 fetchModelInfo(),
// // //                 fetchModelVersions(),
// // //             ]);
// // //             setInfo(infoRes);
// // //             setVersions(versionsRes);
// // //         } catch (err) {
// // //             console.error(err);
// // //             setError("Failed to load model information.");
// // //         } finally {
// // //             setLoading(false);
// // //         }
// // //     };

// // //     useEffect(() => {
// // //         loadData();
// // //     }, []);

// // //     // Open the custom panel instead of using window.confirm
// // //     const handleRetrain = () => {
// // //         setRetrainResult(null);
// // //         setTrainingSource("existing");
// // //         setUploadFile(null);
// // //         setDatasetPreview(null);
// // //         setPreviewError("");
// // //         setShowRetrainPanel(true);
// // //     };

// // //     const handleConfirmRetrain = async () => {
// // //         // Basic front-end validation
// // //         if (trainingSource === "upload" && !uploadFile) {
// // //             setRetrainResult({
// // //                 ok: false,
// // //                 source: trainingSource,
// // //                 message: "Please select a CSV file before starting retraining.",
// // //             });
// // //             return;
// // //         }

// // //         const currentSource = trainingSource;

// // //         try {
// // //             setRetraining(true);
// // //             setRetrainResult(null);

// // //             const result = await retrainModel({
// // //                 source: currentSource,
// // //                 file: uploadFile,
// // //             });

// // //             // Attach source for better explanation in the UI
// // //             setRetrainResult({
// // //                 ...result,
// // //                 source: currentSource,
// // //             });
// // //             setShowRetrainPanel(false);

// // //             // After retrain, reload info / versions
// // //             await loadData();
// // //         } catch (err) {
// // //             console.error(err);
// // //             const data = err.response?.data;
// // //             if (data) {
// // //                 setRetrainResult({
// // //                     ...data,
// // //                     source: currentSource,
// // //                     ok: data.ok === true ? true : false,
// // //                 });
// // //             } else {
// // //                 setRetrainResult({
// // //                     ok: false,
// // //                     source: currentSource,
// // //                     message:
// // //                         "Training request failed due to a network or server error.",
// // //                 });
// // //             }
// // //         } finally {
// // //             setRetraining(false);
// // //         }
// // //     };

// // //     const handleReload = async () => {
// // //         try {
// // //             setReloadLoading(true);
// // //             setError("");
// // //             const newInfo = await reloadModel();
// // //             setInfo(newInfo);
// // //         } catch (err) {
// // //             console.error(err);
// // //             setError("Failed to reload model from active version.");
// // //         } finally {
// // //             setReloadLoading(false);
// // //         }
// // //     };

// // //     const handleSwitch = async (versionId) => {
// // //         if (!window.confirm(`Switch active model to ${versionId}?`)) return;
// // //         try {
// // //             setSwitchingId(versionId);
// // //             setError("");
// // //             const newInfo = await switchModelVersion(versionId);
// // //             setInfo(newInfo);
// // //             await loadData();
// // //         } catch (err) {
// // //             console.error(err);
// // //             setError("Failed to switch model version.");
// // //         } finally {
// // //             setSwitchingId(null);
// // //         }
// // //     };

// // //     const safeToFixed = (value, digits = 3) => {
// // //         if (typeof value !== "number") return "N/A";
// // //         return value.toFixed(digits);
// // //     };

// // //     const renderSourceDescription = (source) => {
// // //         if (!source) return null;
// // //         if (source === "existing") {
// // //             return "Existing CSV file on the server (data/ml_full_features.csv) was used as the training dataset.";
// // //         }
// // //         if (source === "upload") {
// // //             return "The CSV file you uploaded in this session was used as the training dataset.";
// // //         }
// // //         if (source === "db") {
// // //             return "The training dataset was prepared automatically from the database.";
// // //         }
// // //         return null;
// // //     };

// // //     const handlePreviewDataset = async () => {
// // //         // For now, preview is supported for "existing" and "db".
// // //         if (trainingSource === "upload") {
// // //             setDatasetPreview(null);
// // //             setPreviewError(
// // //                 "Preview is available for the built-in CSV and database-generated dataset. For an uploaded CSV, please review the file before uploading."
// // //             );
// // //             return;
// // //         }

// // //         try {
// // //             setPreviewLoading(true);
// // //             setPreviewError("");
// // //             setDatasetPreview(null);

// // //             const data = await previewTrainingCsv(trainingSource);
// // //             setDatasetPreview(data);
// // //         } catch (err) {
// // //             console.error(err);
// // //             const msg =
// // //                 err.response?.data?.message ||
// // //                 "Failed to load training dataset preview.";
// // //             setPreviewError(msg);
// // //         } finally {
// // //             setPreviewLoading(false);
// // //         }
// // //     };

// // //     return (
// // //         <div className="space-y-6">
// // //             <h1 className="text-2xl font-bold mb-2">ML Model &amp; Training</h1>
// // //             <p className="text-sm text-muted-foreground">
// // //                 Manage retraining, deployment, and versioning of the CLO risk prediction
// // //                 model. Only Master Administrator can access this page.
// // //             </p>

// // //             {error && (
// // //                 <div className="rounded-md bg-red-100 text-red-700 px-3 py-2 text-sm">
// // //                     {error}
// // //                 </div>
// // //             )}

// // //             {loading ? (
// // //                 <div className="animate-pulse text-sm text-muted-foreground">
// // //                     Loading model information...
// // //                 </div>
// // //             ) : info ? (
// // //                 <div className="grid gap-4">
// // //                     {/* Active model card */}
// // //                     <div className="border rounded-xl p-4 shadow-sm bg-white">
// // //                         <h2 className="text-lg font-semibold mb-2">Active Model</h2>
// // //                         <div className="text-sm space-y-1">
// // //                             <p>
// // //                                 <span className="font-medium">Version:</span>{" "}
// // //                                 {info.version || "unknown"}
// // //                             </p>
// // //                             <p>
// // //                                 <span className="font-medium">Trained at:</span>{" "}
// // //                                 {info.trained_at}
// // //                             </p>
// // //                             <p>
// // //                                 <span className="font-medium">AUC-ROC:</span>{" "}
// // //                                 {safeToFixed(info.auc_roc, 3)}
// // //                             </p>
// // //                             <p>
// // //                                 <span className="font-medium">Average Precision:</span>{" "}
// // //                                 {safeToFixed(info.average_precision, 3)}
// // //                             </p>
// // //                             <p>
// // //                                 <span className="font-medium">Threshold:</span>{" "}
// // //                                 {safeToFixed(info.threshold, 2)}
// // //                             </p>
// // //                             <p>
// // //                                 <span className="font-medium">Features:</span>{" "}
// // //                                 {info.feature_count ?? "N/A"}
// // //                             </p>
// // //                             <p>
// // //                                 <span className="font-medium">Early warning mode:</span>{" "}
// // //                                 {info.early_warning ? "Enabled" : "Disabled"}
// // //                             </p>
// // //                         </div>

// // //                         <div className="mt-4 flex gap-3">
// // //                             <button
// // //                                 onClick={handleReload}
// // //                                 disabled={reloadLoading}
// // //                                 className="px-3 py-2 rounded-md text-sm bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
// // //                             >
// // //                                 {reloadLoading ? "Reloading..." : "Reload active model"}
// // //                             </button>
// // //                             <button
// // //                                 onClick={handleRetrain}
// // //                                 disabled={retraining}
// // //                                 className="px-3 py-2 rounded-md text-sm bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
// // //                             >
// // //                                 {retraining ? "Retraining..." : "Retrain"}
// // //                             </button>
// // //                         </div>

// // //                         {/* Custom retrain panel */}
// // //                         {showRetrainPanel && (
// // //                             <div className="mt-4 border rounded-md p-3 bg-slate-50 text-xs space-y-2">
// // //                                 <div className="font-semibold mb-1">
// // //                                     Retrain model with new data
// // //                                 </div>
// // //                                 <p className="text-xs text-muted-foreground">
// // //                                     Choose how to prepare the training dataset. This operation
// // //                                     may take time depending on data size.
// // //                                 </p>

// // //                                 <div className="space-y-2 mt-2">
// // //                                     <label className="flex items-center gap-2 text-xs">
// // //                                         <input
// // //                                             type="radio"
// // //                                             name="trainingSource"
// // //                                             value="existing"
// // //                                             checked={trainingSource === "existing"}
// // //                                             onChange={() => {
// // //                                                 setTrainingSource("existing");
// // //                                                 setPreviewError("");
// // //                                                 setDatasetPreview(null);
// // //                                             }}
// // //                                         />
// // //                                         <span>Use existing CSV file on the server</span>
// // //                                     </label>

// // //                                     <label className="flex items-center gap-2 text-xs">
// // //                                         <input
// // //                                             type="radio"
// // //                                             name="trainingSource"
// // //                                             value="upload"
// // //                                             checked={trainingSource === "upload"}
// // //                                             onChange={() => {
// // //                                                 setTrainingSource("upload");
// // //                                                 setPreviewError("");
// // //                                                 setDatasetPreview(null);
// // //                                             }}
// // //                                         />
// // //                                         <span>Upload a CSV file manually</span>
// // //                                     </label>

// // //                                     {trainingSource === "upload" && (
// // //                                         <div className="pl-5">
// // //                                             <input
// // //                                                 type="file"
// // //                                                 accept=".csv,text/csv"
// // //                                                 onChange={(e) =>
// // //                                                     setUploadFile(e.target.files?.[0] || null)
// // //                                                 }
// // //                                                 className="text-xs"
// // //                                             />
// // //                                             <p className="text-[11px] text-muted-foreground mt-1">
// // //                                                 Expected columns: student_id, course_id, clo_id,
// // //                                                 one or more numeric feature columns, and
// // //                                                 clo_achieved (0 or 1).
// // //                                             </p>
// // //                                         </div>
// // //                                     )}

// // //                                     <label className="flex items-center gap-2 text-xs">
// // //                                         <input
// // //                                             type="radio"
// // //                                             name="trainingSource"
// // //                                             value="db"
// // //                                             checked={trainingSource === "db"}
// // //                                             onChange={() => {
// // //                                                 setTrainingSource("db");
// // //                                                 setPreviewError("");
// // //                                                 setDatasetPreview(null);
// // //                                             }}
// // //                                         />
// // //                                         <span>Generate training data from database</span>
// // //                                     </label>
// // //                                 </div>

// // //                                 <div className="mt-3 flex flex-wrap gap-2">
// // //                                     <button
// // //                                         onClick={handleConfirmRetrain}
// // //                                         disabled={retraining}
// // //                                         className="px-3 py-1.5 rounded-md text-xs bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
// // //                                     >
// // //                                         {retraining ? "Starting..." : "Start retraining"}
// // //                                     </button>
// // //                                     <button
// // //                                         onClick={() => {
// // //                                             setShowRetrainPanel(false);
// // //                                             setUploadFile(null);
// // //                                             setDatasetPreview(null);
// // //                                             setPreviewError("");
// // //                                         }}
// // //                                         className="px-3 py-1.5 rounded-md text-xs bg-slate-200 text-slate-800 hover:bg-slate-300"
// // //                                     >
// // //                                         Cancel
// // //                                     </button>

// // //                                     <button
// // //                                         type="button"
// // //                                         onClick={handlePreviewDataset}
// // //                                         disabled={previewLoading}
// // //                                         className="px-3 py-1.5 rounded-md text-xs bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50"
// // //                                     >
// // //                                         {previewLoading
// // //                                             ? "Preparing preview..."
// // //                                             : "Preview training dataset"}
// // //                                     </button>
// // //                                 </div>

// // //                                 {previewError && (
// // //                                     <div className="mt-2 rounded-md bg-red-100 text-red-700 px-3 py-2 text-[11px]">
// // //                                         {previewError}
// // //                                     </div>
// // //                                 )}

// // //                                 {datasetPreview && datasetPreview.ok && (
// // //                                     <div className="mt-3 border rounded-md p-2 bg-white text-[11px] max-h-64 overflow-auto">
// // //                                         <div className="mb-1">
// // //                                             <div className="font-semibold">
// // //                                                 Training dataset preview
// // //                                             </div>
// // //                                             <div className="text-muted-foreground">
// // //                                                 Mode: {datasetPreview.mode} <br />
// // //                                                 File: {datasetPreview.path || ""} <br />
// // //                                                 Total non-empty lines:{" "}
// // //                                                 {datasetPreview.totalLines}
// // //                                             </div>
// // //                                         </div>
// // //                                         <div className="mt-2">
// // //                                             <div className="font-semibold mb-1">Header</div>
// // //                                             <pre className="bg-slate-50 rounded px-2 py-1 overflow-auto">
// // //                                                 {datasetPreview.header}
// // //                                             </pre>
// // //                                         </div>
// // //                                         {datasetPreview.preview &&
// // //                                             datasetPreview.preview.length > 0 && (
// // //                                                 <div className="mt-2">
// // //                                                     <div className="font-semibold mb-1">
// // //                                                         First rows
// // //                                                     </div>
// // //                                                     <pre className="bg-slate-50 rounded px-2 py-1 overflow-auto">
// // //                                                         {datasetPreview.preview.join("\n")}
// // //                                                     </pre>
// // //                                                 </div>
// // //                                             )}
// // //                                     </div>
// // //                                 )}
// // //                             </div>
// // //                         )}

// // //                         {retrainResult && (
// // //                             <div className="mt-3 text-xs whitespace-pre-wrap bg-slate-50 border rounded-md p-2 max-h-60 overflow-auto">
// // //                                 {(() => {
// // //                                     const statusOk =
// // //                                         retrainResult.ok === true &&
// // //                                             retrainResult.exitCode === 0
// // //                                             ? true
// // //                                             : retrainResult.ok === true &&
// // //                                                 retrainResult.exitCode === undefined
// // //                                                 ? true
// // //                                                 : false;

// // //                                     const sourceDescription = renderSourceDescription(
// // //                                         retrainResult.source
// // //                                     );

// // //                                     return (
// // //                                         <>
// // //                                             <div className="mb-1">
// // //                                                 <span className="font-semibold">
// // //                                                     Overall status:
// // //                                                 </span>{" "}
// // //                                                 <span
// // //                                                     className={
// // //                                                         statusOk
// // //                                                             ? "text-emerald-700"
// // //                                                             : "text-red-700"
// // //                                                     }
// // //                                                 >
// // //                                                     {statusOk
// // //                                                         ? "Model retraining completed successfully."
// // //                                                         : "Model retraining did not complete successfully."}
// // //                                                 </span>
// // //                                             </div>

// // //                                             {sourceDescription && (
// // //                                                 <p className="text-[11px] text-muted-foreground mb-1">
// // //                                                     {sourceDescription}
// // //                                                 </p>
// // //                                             )}

// // //                                             {typeof retrainResult.exitCode === "number" && (
// // //                                                 <p className="text-[11px] text-muted-foreground mb-1">
// // //                                                     Exit code reported by training script:{" "}
// // //                                                     {retrainResult.exitCode}
// // //                                                 </p>
// // //                                             )}

// // //                                             {retrainResult.message && (
// // //                                                 <div className="mb-1">
// // //                                                     <span className="font-semibold">
// // //                                                         Backend message:
// // //                                                     </span>{" "}
// // //                                                     {retrainResult.message}
// // //                                                 </div>
// // //                                             )}

// // //                                             {retrainResult.stdout && (
// // //                                                 <>
// // //                                                     <div className="mt-1 font-semibold">
// // //                                                         Trainer output (stdout):
// // //                                                     </div>
// // //                                                     <pre className="mt-0.5">
// // //                                                         {retrainResult.stdout}
// // //                                                     </pre>
// // //                                                 </>
// // //                                             )}

// // //                                             {retrainResult.stderr && (
// // //                                                 <>
// // //                                                     <div className="mt-2 font-semibold">
// // //                                                         Trainer warnings / errors (stderr):
// // //                                                     </div>
// // //                                                     <pre className="mt-0.5">
// // //                                                         {retrainResult.stderr}
// // //                                                     </pre>
// // //                                                 </>
// // //                                             )}
// // //                                         </>
// // //                                     );
// // //                                 })()}
// // //                             </div>
// // //                         )}
// // //                     </div>
// // //                 </div>
// // //             ) : (
// // //                 <div className="text-sm text-muted-foreground">
// // //                     No active model info available.
// // //                 </div>
// // //             )}

// // //             {/* Versions table */}
// // //             <div className="border rounded-xl p-4 shadow-sm bg-white">
// // //                 <h2 className="text-lg font-semibold mb-3">Model Versions</h2>
// // //                 {versions.length === 0 ? (
// // //                     <p className="text-sm text-muted-foreground">
// // //                         No model versions found in artifacts folder.
// // //                     </p>
// // //                 ) : (
// // //                     <div className="overflow-x-auto text-sm">
// // //                         <table className="min-w-full border-collapse">
// // //                             <thead>
// // //                                 <tr className="border-b bg-slate-50">
// // //                                     <th className="text-left px-2 py-1">Version ID</th>
// // //                                     <th className="text-left px-2 py-1">Trained At</th>
// // //                                     <th className="text-left px-2 py-1">AUC</th>
// // //                                     <th className="text-left px-2 py-1">Avg Precision</th>
// // //                                     <th className="text-left px-2 py-1">Features</th>
// // //                                     <th className="text-left px-2 py-1">Active</th>
// // //                                     <th className="text-left px-2 py-1">Action</th>
// // //                                 </tr>
// // //                             </thead>
// // //                             <tbody>
// // //                                 {versions.map((v) => (
// // //                                     <tr key={v.id} className="border-b last:border-0">
// // //                                         <td className="px-2 py-1 font-mono text-xs">{v.id}</td>
// // //                                         <td className="px-2 py-1">{v.info.trained_at}</td>
// // //                                         <td className="px-2 py-1">
// // //                                             {safeToFixed(v.info.auc_roc, 3)}
// // //                                         </td>
// // //                                         <td className="px-2 py-1">
// // //                                             {safeToFixed(v.info.average_precision, 3)}
// // //                                         </td>
// // //                                         <td className="px-2 py-1">{v.info.feature_count}</td>
// // //                                         <td className="px-2 py-1">
// // //                                             {v.is_active ? (
// // //                                                 <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
// // //                                                     Active
// // //                                                 </span>
// // //                                             ) : (
// // //                                                 "-"
// // //                                             )}
// // //                                         </td>
// // //                                         <td className="px-2 py-1">
// // //                                             {!v.is_active && (
// // //                                                 <button
// // //                                                     onClick={() => handleSwitch(v.id)}
// // //                                                     disabled={switchingId === v.id}
// // //                                                     className="px-2 py-1 rounded-md text-xs bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50"
// // //                                                 >
// // //                                                     {switchingId === v.id
// // //                                                         ? "Switching..."
// // //                                                         : "Use this version"}
// // //                                                 </button>
// // //                                             )}
// // //                                         </td>
// // //                                     </tr>
// // //                                 ))}
// // //                             </tbody>
// // //                         </table>
// // //                     </div>
// // //                 )}
// // //             </div>
// // //         </div>
// // //     );
// // // }

// import { useEffect, useMemo, useState } from "react";
// import {
//     fetchModelInfo,
//     fetchModelVersions,
//     retrainModel,
//     reloadModel,
//     switchModelVersion,
//     previewTrainingCsv,
// } from "../../../api/mlAdminApi";
// import {
//     CheckCircle2,
//     Copy,
//     CalendarDays,
//     Clock,
//     RotateCw,
//     Wrench,
//     AlertTriangle,
//     ChevronLeft,
//     ChevronRight,
// } from "lucide-react";

// export default function MlModelManager() {
//     const [info, setInfo] = useState(null);
//     const [versions, setVersions] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [retraining, setRetraining] = useState(false);
//     const [retrainResult, setRetrainResult] = useState(null);
//     const [switchingId, setSwitchingId] = useState(null);
//     const [reloadLoading, setReloadLoading] = useState(false);
//     const [error, setError] = useState("");

//     // State for retrain configuration
//     const [showRetrainPanel, setShowRetrainPanel] = useState(false);
//     const [trainingSource, setTrainingSource] = useState("existing"); // "existing" | "upload" | "db"
//     const [uploadFile, setUploadFile] = useState(null);

//     // Dataset preview state
//     const [datasetPreview, setDatasetPreview] = useState(null);
//     const [previewLoading, setPreviewLoading] = useState(false);
//     const [previewError, setPreviewError] = useState("");

//     const loadData = async () => {
//         try {
//             setLoading(true);
//             setError("");
//             const [infoRes, versionsRes] = await Promise.all([
//                 fetchModelInfo(),
//                 fetchModelVersions(),
//             ]);
//             setInfo(infoRes);
//             setVersions(versionsRes);
//         } catch (err) {
//             console.error(err);
//             setError("Failed to load model information.");
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         loadData();
//     }, []);

//     // Open the custom panel instead of using window.confirm
//     const handleRetrain = () => {
//         setRetrainResult(null);
//         setTrainingSource("existing");
//         setUploadFile(null);
//         setDatasetPreview(null);
//         setPreviewError("");
//         setShowRetrainPanel(true);
//     };

//     const handleConfirmRetrain = async () => {
//         // Basic front-end validation
//         if (trainingSource === "upload" && !uploadFile) {
//             setRetrainResult({
//                 ok: false,
//                 source: trainingSource,
//                 message: "Please select a CSV file before starting retraining.",
//             });
//             return;
//         }

//         const currentSource = trainingSource;

//         try {
//             setRetraining(true);
//             setRetrainResult(null);

//             const result = await retrainModel({
//                 source: currentSource,
//                 file: uploadFile,
//             });

//             // Attach source for better explanation in the UI
//             setRetrainResult({
//                 ...result,
//                 source: currentSource,
//             });
//             setShowRetrainPanel(false);

//             // After retrain, reload info / versions
//             await loadData();
//         } catch (err) {
//             console.error(err);
//             const data = err.response?.data;
//             if (data) {
//                 setRetrainResult({
//                     ...data,
//                     source: currentSource,
//                     ok: data.ok === true ? true : false,
//                 });
//             } else {
//                 setRetrainResult({
//                     ok: false,
//                     source: currentSource,
//                     message: "Training request failed due to a network or server error.",
//                 });
//             }
//         } finally {
//             setRetraining(false);
//         }
//     };

//     const handleReload = async () => {
//         try {
//             setReloadLoading(true);
//             setError("");
//             const newInfo = await reloadModel();
//             setInfo(newInfo);
//         } catch (err) {
//             console.error(err);
//             setError("Failed to reload model from active version.");
//         } finally {
//             setReloadLoading(false);
//         }
//     };

//     const handleSwitch = async (versionId) => {
//         if (!window.confirm(`Switch active model to ${versionId}?`)) return;
//         try {
//             setSwitchingId(versionId);
//             setError("");
//             const newInfo = await switchModelVersion(versionId);
//             setInfo(newInfo);
//             await loadData();
//         } catch (err) {
//             console.error(err);
//             setError("Failed to switch model version.");
//         } finally {
//             setSwitchingId(null);
//         }
//     };

//     const safeToFixed = (value, digits = 3) => {
//         if (typeof value !== "number") return "N/A";
//         return value.toFixed(digits);
//     };

//     const renderSourceDescription = (source) => {
//         if (!source) return null;
//         if (source === "existing") {
//             return "Existing CSV file on the server (data/ml_full_features.csv) was used as the training dataset.";
//         }
//         if (source === "upload") {
//             return "The CSV file you uploaded in this session was used as the training dataset.";
//         }
//         if (source === "db") {
//             return "The training dataset was prepared automatically from the database.";
//         }
//         return null;
//     };

//     const handlePreviewDataset = async () => {
//         // For now, preview is supported for "existing" and "db".
//         if (trainingSource === "upload") {
//             setDatasetPreview(null);
//             setPreviewError(
//                 "Preview is available for the built-in CSV and database-generated dataset. For an uploaded CSV, please review the file before uploading."
//             );
//             return;
//         }

//         try {
//             setPreviewLoading(true);
//             setPreviewError("");
//             setDatasetPreview(null);

//             const data = await previewTrainingCsv(trainingSource);
//             setDatasetPreview(data);
//         } catch (err) {
//             console.error(err);
//             const msg =
//                 err.response?.data?.message || "Failed to load training dataset preview.";
//             setPreviewError(msg);
//         } finally {
//             setPreviewLoading(false);
//         }
//     };

//     const trainedDateTime = useMemo(() => {
//         // Mockup shows date + time separately. We’ll attempt to split safely.
//         // If backend gives ISO or "YYYY-MM-DD HH:mm:ss", this works. Otherwise we show as-is.
//         const t = info?.trained_at;
//         if (!t) return { date: "—", time: "—" };

//         const s = String(t);
//         // Try ISO: 2025-11-28T03:01:17Z
//         if (s.includes("T")) {
//             const [d, rest] = s.split("T");
//             const time = rest.replace("Z", "").slice(0, 8);
//             return { date: d, time: `${time} UTC` };
//         }
//         // Try "YYYY-MM-DD HH:mm:ss"
//         if (s.includes(" ")) {
//             const [d, time] = s.split(" ");
//             return { date: d, time: time ? `${time} UTC` : "—" };
//         }
//         return { date: s, time: "—" };
//     }, [info?.trained_at]);

//     const copyVersion = async () => {
//         const v = info?.version || "";
//         if (!v) return;
//         try {
//             await navigator.clipboard.writeText(v);
//         } catch {
//             // silent (UI-only)
//         }
//     };

//     return (
//         <div className="max-w-[1600px] mx-auto font-san">
//             {/* INLINE NAVBAR / BREADCRUMB (ADDED ONLY) */}
//             <div className="border-b border-slate-200 bg-white px-6 py-3">
//                 <div className="text-sm text-slate-500 font-medium">
//                     / ML Model &amp; Training
//                 </div>
//             </div>
//             {/* Page header (matches mockup) */}
//             <div className="flex items-start justify-between p-4">
//                 <div>
//                     <div className="flex items-center gap-3">
//                         <h1 className="text-2xl font-bold text-slate-900">ML Model &amp; Training</h1>
//                         <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
//                             v2.4
//                         </span>
//                     </div>
//                     <p className="text-sm text-slate-500 mt-1">
//                         Manage retraining, deployment, and versioning of the CLO risk prediction model.
//                     </p>
//                 </div>
//             </div>

//             {error && (
//                 <div className="rounded-md bg-red-100 text-red-700 px-3 py-2 text-sm border border-red-200">
//                     {error}
//                 </div>
//             )}

//             {loading ? (
//                 <div className="animate-pulse text-sm text-slate-500">
//                     Loading model information...
//                 </div>
//             ) : info ? (
//                 <div className="space-y-6 w-[98%] mx-auto m-4" >
//                     {/* Active Model Status card (mockup style) */}
//                     <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
//                         {/* top gradient stroke like mockup */}
//                         <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />

//                         {/* header row */}

//                         <div className="px-6 py-5 flex items-center justify-between">
//                             <div className="flex items-center gap-4">
//                                 <div className="h-11 w-11 rounded-xl bg-emerald-100 flex items-center justify-center">
//                                     <CheckCircle2 className="h-6 w-6 text-emerald-600" />
//                                 </div>
//                                 <div>
//                                     <h2 className="text-lg font-semibold text-slate-900">
//                                         Active Model Status
//                                     </h2>
//                                     <p className="text-sm text-slate-500">
//                                         Currently serving predictions
//                                     </p>
//                                 </div>
//                             </div>

//                             <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-emerald-600 text-white shadow-sm">
//                                 <span className="h-2 w-2 rounded-full bg-white/90" />
//                                 Live Production
//                             </span>
//                         </div>

//                         {/* content grid */}
//                         <div className="px-6 pb-6">
//                             <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
//                                 {/* left block (version + training timestamp) */}
//                                 <div className="lg:col-span-5 space-y-6">
//                                     {/* VERSION IDENTITY */}
//                                     <div>
//                                         <div className="text-xs font-bold tracking-widest text-indigo-600">
//                                             VERSION IDENTITY
//                                         </div>

//                                         <div className="mt-2 flex items-center gap-2">
//                                             <div className="flex-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-sm text-indigo-700">
//                                                 {info.version || "unknown"}
//                                             </div>
//                                             <button
//                                                 type="button"
//                                                 onClick={copyVersion}
//                                                 className="h-10 w-10 rounded-lg border border-indigo-200 bg-white hover:bg-slate-50 flex items-center justify-center"
//                                                 title="Copy version"
//                                             >
//                                                 <Copy className="h-4 w-4 text-indigo-600" />
//                                             </button>
//                                         </div>
//                                     </div>

//                                     {/* TRAINING TIMESTAMP */}
//                                     <div>
//                                         <div className="text-xs font-bold tracking-widest text-indigo-600">
//                                             TRAINING TIMESTAMP
//                                         </div>

//                                         <div className="mt-2 rounded-xl border border-slate-200 bg-white px-4 py-4">
//                                             <div className="flex items-center gap-3 text-sm text-slate-700">
//                                                 <CalendarDays className="h-4 w-4 text-slate-400" />
//                                                 <span className="font-medium">{trainedDateTime.date}</span>
//                                             </div>
//                                             <div className="flex items-center gap-3 text-sm text-slate-700 mt-2">
//                                                 <Clock className="h-4 w-4 text-slate-400" />
//                                                 <span className="font-medium">{trainedDateTime.time}</span>
//                                             </div>
//                                         </div>
//                                     </div>
//                                 </div>

//                                 {/* metric tiles row (mockup pastel cards + bars) */}
//                                 <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
//                                     <MetricTile
//                                         title="AUC-ROC"
//                                         value={safeToFixed(info.auc_roc, 3)}
//                                         barValue={typeof info.auc_roc === "number" ? info.auc_roc : null}
//                                         theme="blue"
//                                     />
//                                     <MetricTile
//                                         title="AVG PRECISION"
//                                         value={safeToFixed(info.average_precision, 3)}
//                                         barValue={
//                                             typeof info.average_precision === "number"
//                                                 ? info.average_precision
//                                                 : null
//                                         }
//                                         theme="purple"
//                                     />
//                                     <MetricTile
//                                         title="THRESHOLD"
//                                         value={safeToFixed(info.threshold, 2)}
//                                         subtitle="Standard cut-off"
//                                         barValue={typeof info.threshold === "number" ? info.threshold : null}
//                                         theme="orange"
//                                         barMax={1}
//                                     />
//                                     <MetricTile
//                                         title="FEATURES"
//                                         value={info.feature_count ?? "N/A"}
//                                         subtitle="Input variables"
//                                         theme="green"
//                                         hideBar
//                                     />
//                                 </div>

//                                 {/* footer row inside card: early warning left + actions right */}
//                                 <div className="lg:col-span-12 mt-2 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
//                                     <div className="lg:col-span-5">
//                                         <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 flex items-center gap-3">
//                                             <div className="h-9 w-9 rounded-lg bg-orange-100 flex items-center justify-center">
//                                                 <AlertTriangle className="h-5 w-5 text-orange-600" />
//                                             </div>
//                                             <div className="text-sm">
//                                                 <span className="text-orange-700 font-semibold">
//                                                     Early warning mode:
//                                                 </span>{" "}
//                                                 <span className="text-orange-700 font-semibold">
//                                                     {info.early_warning ? "Enabled" : "Disabled"}
//                                                 </span>
//                                             </div>
//                                         </div>
//                                     </div>

//                                     <div className="lg:col-span-7 flex justify-start lg:justify-end gap-3">
//                                         <button
//                                             onClick={handleReload}
//                                             disabled={reloadLoading}
//                                             className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
//                                         >
//                                             <RotateCw className="h-4 w-4" />
//                                             {reloadLoading ? "Reloading..." : "Reload active model"}
//                                         </button>

//                                         <button
//                                             onClick={handleRetrain}
//                                             disabled={retraining}
//                                             className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
//                                         >
//                                             <Wrench className="h-4 w-4 text-slate-700" />
//                                             {retraining ? "Retraining..." : "Retrain"}
//                                         </button>
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Custom retrain panel (same functionality, styled to match theme) */}
//                             {showRetrainPanel && (
//                                 <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
//                                     <div className="flex items-center justify-between">
//                                         <div>
//                                             <div className="text-sm font-semibold text-slate-900">
//                                                 Retrain model with new data
//                                             </div>
//                                             <p className="text-xs text-slate-500 mt-1">
//                                                 Choose how to prepare the training dataset. This operation may take time depending on data size.
//                                             </p>
//                                         </div>
//                                     </div>

//                                     <div className="mt-4 space-y-3 text-sm">
//                                         <label className="flex items-center gap-3">
//                                             <input
//                                                 type="radio"
//                                                 name="trainingSource"
//                                                 value="existing"
//                                                 checked={trainingSource === "existing"}
//                                                 onChange={() => {
//                                                     setTrainingSource("existing");
//                                                     setPreviewError("");
//                                                     setDatasetPreview(null);
//                                                 }}
//                                             />
//                                             <span className="text-slate-800">Use existing CSV file on the server</span>
//                                         </label>

//                                         <label className="flex items-center gap-3">
//                                             <input
//                                                 type="radio"
//                                                 name="trainingSource"
//                                                 value="upload"
//                                                 checked={trainingSource === "upload"}
//                                                 onChange={() => {
//                                                     setTrainingSource("upload");
//                                                     setPreviewError("");
//                                                     setDatasetPreview(null);
//                                                 }}
//                                             />
//                                             <span className="text-slate-800">Upload a CSV file manually</span>
//                                         </label>

//                                         {trainingSource === "upload" && (
//                                             <div className="pl-7">
//                                                 <input
//                                                     type="file"
//                                                     accept=".csv,text/csv"
//                                                     onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
//                                                     className="text-xs"
//                                                 />
//                                                 <p className="text-[11px] text-slate-500 mt-2">
//                                                     Expected columns: student_id, course_id, clo_id, one or more numeric feature columns, and clo_achieved (0 or 1).
//                                                 </p>
//                                             </div>
//                                         )}

//                                         <label className="flex items-center gap-3">
//                                             <input
//                                                 type="radio"
//                                                 name="trainingSource"
//                                                 value="db"
//                                                 checked={trainingSource === "db"}
//                                                 onChange={() => {
//                                                     setTrainingSource("db");
//                                                     setPreviewError("");
//                                                     setDatasetPreview(null);
//                                                 }}
//                                             />
//                                             <span className="text-slate-800">Generate training data from database</span>
//                                         </label>
//                                     </div>

//                                     <div className="mt-5 flex flex-wrap gap-3">
//                                         <button
//                                             onClick={handleConfirmRetrain}
//                                             disabled={retraining}
//                                             className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
//                                         >
//                                             {retraining ? "Starting..." : "Start retraining"}
//                                         </button>

//                                         <button
//                                             onClick={() => {
//                                                 setShowRetrainPanel(false);
//                                                 setUploadFile(null);
//                                                 setDatasetPreview(null);
//                                                 setPreviewError("");
//                                             }}
//                                             className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-100"
//                                         >
//                                             Cancel
//                                         </button>

//                                         <button
//                                             type="button"
//                                             onClick={handlePreviewDataset}
//                                             disabled={previewLoading}
//                                             className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-950 disabled:opacity-50"
//                                         >
//                                             {previewLoading ? "Preparing preview..." : "Preview training dataset"}
//                                         </button>
//                                     </div>

//                                     {previewError && (
//                                         <div className="mt-4 rounded-xl bg-red-50 text-red-700 px-4 py-3 text-xs border border-red-200">
//                                             {previewError}
//                                         </div>
//                                     )}

//                                     {datasetPreview && datasetPreview.ok && (
//                                         <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-[11px] max-h-64 overflow-auto">
//                                             <div className="mb-2">
//                                                 <div className="font-semibold text-slate-900">
//                                                     Training dataset preview
//                                                 </div>
//                                                 <div className="text-slate-500">
//                                                     Mode: {datasetPreview.mode} <br />
//                                                     File: {datasetPreview.path || ""} <br />
//                                                     Total non-empty lines: {datasetPreview.totalLines}
//                                                 </div>
//                                             </div>

//                                             <div className="mt-3">
//                                                 <div className="font-semibold mb-1 text-slate-900">Header</div>
//                                                 <pre className="bg-slate-50 rounded-lg px-3 py-2 overflow-auto border border-slate-200">
//                                                     {datasetPreview.header}
//                                                 </pre>
//                                             </div>

//                                             {datasetPreview.preview && datasetPreview.preview.length > 0 && (
//                                                 <div className="mt-3">
//                                                     <div className="font-semibold mb-1 text-slate-900">First rows</div>
//                                                     <pre className="bg-slate-50 rounded-lg px-3 py-2 overflow-auto border border-slate-200">
//                                                         {datasetPreview.preview.join("\n")}
//                                                     </pre>
//                                                 </div>
//                                             )}
//                                         </div>
//                                     )}
//                                 </div>
//                             )}

//                             {/* retrainResult output (same logic, styled) */}
//                             {retrainResult && (
//                                 <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs max-h-72 overflow-auto">
//                                     {(() => {
//                                         const statusOk =
//                                             retrainResult.ok === true && retrainResult.exitCode === 0
//                                                 ? true
//                                                 : retrainResult.ok === true &&
//                                                     retrainResult.exitCode === undefined
//                                                     ? true
//                                                     : false;

//                                         const sourceDescription = renderSourceDescription(retrainResult.source);

//                                         return (
//                                             <>
//                                                 <div className="mb-2">
//                                                     <span className="font-semibold text-slate-900">
//                                                         Overall status:
//                                                     </span>{" "}
//                                                     <span className={statusOk ? "text-emerald-700" : "text-red-700"}>
//                                                         {statusOk
//                                                             ? "Model retraining completed successfully."
//                                                             : "Model retraining did not complete successfully."}
//                                                     </span>
//                                                 </div>

//                                                 {sourceDescription && (
//                                                     <p className="text-[11px] text-slate-500 mb-2">
//                                                         {sourceDescription}
//                                                     </p>
//                                                 )}

//                                                 {typeof retrainResult.exitCode === "number" && (
//                                                     <p className="text-[11px] text-slate-500 mb-2">
//                                                         Exit code reported by training script: {retrainResult.exitCode}
//                                                     </p>
//                                                 )}

//                                                 {retrainResult.message && (
//                                                     <div className="mb-2">
//                                                         <span className="font-semibold text-slate-900">
//                                                             Backend message:
//                                                         </span>{" "}
//                                                         {retrainResult.message}
//                                                     </div>
//                                                 )}

//                                                 {retrainResult.stdout && (
//                                                     <>
//                                                         <div className="mt-3 font-semibold text-slate-900">
//                                                             Trainer output (stdout):
//                                                         </div>
//                                                         <pre className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-auto">
//                                                             {retrainResult.stdout}
//                                                         </pre>
//                                                     </>
//                                                 )}

//                                                 {retrainResult.stderr && (
//                                                     <>
//                                                         <div className="mt-3 font-semibold text-slate-900">
//                                                             Trainer warnings / errors (stderr):
//                                                         </div>
//                                                         <pre className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-auto">
//                                                             {retrainResult.stderr}
//                                                         </pre>
//                                                     </>
//                                                 )}
//                                             </>
//                                         );
//                                     })()}
//                                 </div>
//                             )}

//                         </div>

//                         {/* Model Versions History (mockup style) */}
//                         <div className="max-w-[1400px] mx-auto w-[99%] m-4">

//                             <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
//                                 <div className="px-6 py-5 border-b border-slate-200">
//                                     <h2 className="text-lg font-semibold text-slate-900">
//                                         Model Versions History
//                                     </h2>
//                                     <p className="text-sm text-slate-500 mt-1">
//                                         Comprehensive log of trained iterations available for deployment.
//                                     </p>
//                                 </div>

//                                 {versions.length === 0 ? (
//                                     <div className="px-6 py-6 text-sm text-slate-500">
//                                         No model versions found in artifacts folder.
//                                     </div>
//                                 ) : (
//                                     <>
//                                         <div className="overflow-x-auto">
//                                             <table className="min-w-full text-sm">
//                                                 <thead>
//                                                     <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs">
//                                                         <th className="text-left px-6 py-3 tracking-widest">VERSION ID</th>
//                                                         <th className="text-left px-6 py-3 tracking-widest">TRAINED AT</th>
//                                                         <th className="text-center px-6 py-3 tracking-widest">AUC</th>
//                                                         <th className="text-center px-6 py-3 tracking-widest">
//                                                             AVG<br />PRECISION
//                                                         </th>
//                                                         <th className="text-center px-6 py-3 tracking-widest">FEATURES</th>
//                                                         <th className="text-center px-6 py-3 tracking-widest">STATUS</th>
//                                                         <th className="text-right px-6 py-3 tracking-widest"> </th>
//                                                     </tr>
//                                                 </thead>

//                                                 <tbody>
//                                                     {versions.map((v) => {
//                                                         const isActive = !!v.is_active;
//                                                         return (
//                                                             <tr
//                                                                 key={v.id}
//                                                                 className={
//                                                                     isActive
//                                                                         ? "bg-indigo-50/40 border-b border-slate-200"
//                                                                         : "border-b border-slate-200"
//                                                                 }
//                                                             >
//                                                                 <td className="px-6 py-4">
//                                                                     <div className="flex items-center gap-3">
//                                                                         <span
//                                                                             className={
//                                                                                 isActive
//                                                                                     ? "h-2.5 w-2.5 rounded-full bg-indigo-600"
//                                                                                     : "h-2.5 w-2.5 rounded-full bg-slate-300"
//                                                                             }
//                                                                         />
//                                                                         <span
//                                                                             className={
//                                                                                 isActive
//                                                                                     ? "font-mono text-indigo-700 text-xs font-semibold"
//                                                                                     : "font-mono text-slate-700 text-xs"
//                                                                             }
//                                                                         >
//                                                                             {v.id}
//                                                                         </span>
//                                                                     </div>
//                                                                 </td>

//                                                                 <td className="px-6 py-4 text-slate-700">
//                                                                     {v.info.trained_at}
//                                                                 </td>

//                                                                 <td className="px-6 py-4 text-center">
//                                                                     <span className="inline-flex items-center justify-center min-w-[68px] px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
//                                                                         {safeToFixed(v.info.auc_roc, 3)}
//                                                                     </span>
//                                                                 </td>

//                                                                 <td className="px-6 py-4 text-center">
//                                                                     <span className="inline-flex items-center justify-center min-w-[68px] px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
//                                                                         {safeToFixed(v.info.average_precision, 3)}
//                                                                     </span>
//                                                                 </td>

//                                                                 <td className="px-6 py-4 text-center text-slate-700">
//                                                                     {v.info.feature_count}
//                                                                 </td>

//                                                                 <td className="px-6 py-4 text-center">
//                                                                     {isActive ? (
//                                                                         <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
//                                                                             Active
//                                                                         </span>
//                                                                     ) : (
//                                                                         <span className="text-slate-400">-</span>
//                                                                     )}
//                                                                 </td>

//                                                                 <td className="px-6 py-4 text-right">
//                                                                     {!isActive && (
//                                                                         <button
//                                                                             onClick={() => handleSwitch(v.id)}
//                                                                             disabled={switchingId === v.id}
//                                                                             className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
//                                                                         >
//                                                                             {switchingId === v.id ? "Switching..." : "Use"}
//                                                                         </button>
//                                                                     )}
//                                                                 </td>
//                                                             </tr>
//                                                         );
//                                                     })}
//                                                 </tbody>
//                                             </table>
//                                         </div>

//                                         {/* footer like mockup */}
//                                         <div className="px-6 py-4 flex items-center justify-between text-xs text-slate-500">
//                                             <span>
//                                                 Showing 1-{versions.length} of {versions.length} results
//                                             </span>
//                                             <div className="flex items-center gap-2">
//                                                 <button
//                                                     type="button"
//                                                     className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700"
//                                                     aria-label="Previous"
//                                                 >
//                                                     <ChevronLeft className="h-4 w-4" />
//                                                 </button>
//                                                 <button
//                                                     type="button"
//                                                     className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700"
//                                                     aria-label="Next"
//                                                 >
//                                                     <ChevronRight className="h-4 w-4" />
//                                                 </button>
//                                             </div>
//                                         </div>
//                                     </>
//                                 )}
//                             </div>
//                         </div>

//                     </div>
//                 </div>
//             ) : (
//                 <div className="text-sm text-slate-500">No active model info available.</div>
//             )
//             }
//         </div >
//     );
// }

// /**
//  * Metric tile matching mockup:
//  * - pastel bg
//  * - colored label
//  * - big number
//  * - small progress bar
//  */
// function MetricTile({ title, value, subtitle, theme, barValue, barMax = 1, hideBar }) {
//     const themeStyles = {
//         blue: {
//             card: "bg-sky-50 border-sky-200",
//             title: "text-sky-700",
//             bar: "bg-sky-500",
//             track: "bg-sky-100",
//         },
//         purple: {
//             card: "bg-violet-50 border-violet-200",
//             title: "text-violet-700",
//             bar: "bg-violet-500",
//             track: "bg-violet-100",
//         },
//         orange: {
//             card: "bg-amber-50 border-amber-200",
//             title: "text-amber-700",
//             bar: "bg-amber-500",
//             track: "bg-amber-100",
//         },
//         green: {
//             card: "bg-emerald-50 border-emerald-200",
//             title: "text-emerald-700",
//             bar: "bg-emerald-500",
//             track: "bg-emerald-100",
//         },
//     };

//     const s = themeStyles[theme] || themeStyles.blue;

//     const pct = (() => {
//         if (hideBar) return 0;
//         if (typeof barValue !== "number") return 0;
//         const max = typeof barMax === "number" && barMax > 0 ? barMax : 1;
//         const p = Math.max(0, Math.min(1, barValue / max));
//         return Math.round(p * 100);
//     })();

//     return (
//         <div className={`rounded-2xl border ${s.card} p-4`}>
//             <div className={`text-xs font-bold tracking-widest ${s.title}`}>{title}</div>
//             <div className="mt-3 text-3xl font-bold text-slate-900">{value}</div>
//             {subtitle && <div className="mt-1 text-xs text-slate-500">{subtitle}</div>}

//             {!hideBar && (
//                 <div className={`mt-4 h-2 rounded-full ${s.track} overflow-hidden`}>
//                     <div className={`h-full ${s.bar}`} style={{ width: `${pct}%` }} />
//                 </div>
//             )}
//         </div>
//     );
// }

import { useEffect, useMemo, useState } from "react";
import {
    fetchModelInfo,
    fetchModelVersions,
    retrainModel,
    reloadModel,
    switchModelVersion,
    previewTrainingCsv,
} from "../../../api/mlAdminApi";
import {
    CheckCircle2,
    Copy,
    CalendarDays,
    Clock,
    RotateCw,
    Wrench,
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

export default function MlModelManager() {
    const [info, setInfo] = useState(null);
    const [versions, setVersions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [retraining, setRetraining] = useState(false);
    const [retrainResult, setRetrainResult] = useState(null);
    const [switchingId, setSwitchingId] = useState(null);
    const [reloadLoading, setReloadLoading] = useState(false);
    const [error, setError] = useState("");

    // State for retrain configuration
    const [showRetrainPanel, setShowRetrainPanel] = useState(false);
    const [trainingSource, setTrainingSource] = useState("existing"); // "existing" | "upload" | "db"
    const [uploadFile, setUploadFile] = useState(null);

    // Dataset preview state
    const [datasetPreview, setDatasetPreview] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState("");

    // ✅ Switch confirmation modal state
    const [showSwitchModal, setShowSwitchModal] = useState(false);
    const [pendingSwitchId, setPendingSwitchId] = useState(null);

    const loadData = async () => {
        try {
            setLoading(true);
            setError("");
            const [infoRes, versionsRes] = await Promise.all([
                fetchModelInfo(),
                fetchModelVersions(),
            ]);
            setInfo(infoRes);
            setVersions(versionsRes);
        } catch (err) {
            console.error(err);
            setError("Failed to load model information.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Open the custom panel instead of using window.confirm
    const handleRetrain = () => {
        setRetrainResult(null);
        setTrainingSource("existing");
        setUploadFile(null);
        setDatasetPreview(null);
        setPreviewError("");
        setShowRetrainPanel(true);
    };

    const handleConfirmRetrain = async () => {
        // Basic front-end validation
        if (trainingSource === "upload" && !uploadFile) {
            setRetrainResult({
                ok: false,
                source: trainingSource,
                message: "Please select a CSV file before starting retraining.",
            });
            return;
        }

        const currentSource = trainingSource;

        try {
            setRetraining(true);
            setRetrainResult(null);

            const result = await retrainModel({
                source: currentSource,
                file: uploadFile,
            });

            // Attach source for better explanation in the UI
            setRetrainResult({
                ...result,
                source: currentSource,
            });
            setShowRetrainPanel(false);

            // After retrain, reload info / versions
            await loadData();
        } catch (err) {
            console.error(err);
            const data = err.response?.data;
            if (data) {
                setRetrainResult({
                    ...data,
                    source: currentSource,
                    ok: data.ok === true ? true : false,
                });
            } else {
                setRetrainResult({
                    ok: false,
                    source: currentSource,
                    message: "Training request failed due to a network or server error.",
                });
            }
        } finally {
            setRetraining(false);
        }
    };

    const handleReload = async () => {
        try {
            setReloadLoading(true);
            setError("");
            const newInfo = await reloadModel();
            setInfo(newInfo);
        } catch (err) {
            console.error(err);
            setError("Failed to reload model from active version.");
        } finally {
            setReloadLoading(false);
        }
    };

    // ✅ Instead of window.confirm, open modal
    const handleSwitch = (versionId) => {
        setError("");
        setPendingSwitchId(versionId);
        setShowSwitchModal(true);
    };

    // ✅ Modal confirm action
    const confirmSwitch = async () => {
        const versionId = pendingSwitchId;
        if (!versionId) return;

        try {
            setSwitchingId(versionId);
            setError("");
            const newInfo = await switchModelVersion(versionId);
            setInfo(newInfo);
            setShowSwitchModal(false);
            setPendingSwitchId(null);
            await loadData();
        } catch (err) {
            console.error(err);
            setError("Failed to switch model version.");
        } finally {
            setSwitchingId(null);
        }
    };

    // ✅ Modal cancel action
    const cancelSwitch = () => {
        if (switchingId) return; // don’t allow closing while switching
        setShowSwitchModal(false);
        setPendingSwitchId(null);
    };

    const safeToFixed = (value, digits = 3) => {
        if (typeof value !== "number") return "N/A";
        return value.toFixed(digits);
    };

    const renderSourceDescription = (source) => {
        if (!source) return null;
        if (source === "existing") {
            return "Existing CSV file on the server (data/ml_full_features.csv) was used as the training dataset.";
        }
        if (source === "upload") {
            return "The CSV file you uploaded in this session was used as the training dataset.";
        }
        if (source === "db") {
            return "The training dataset was prepared automatically from the database.";
        }
        return null;
    };

    const handlePreviewDataset = async () => {
        // For now, preview is supported for "existing" and "db".
        if (trainingSource === "upload") {
            setDatasetPreview(null);
            setPreviewError(
                "Preview is available for the built-in CSV and database-generated dataset. For an uploaded CSV, please review the file before uploading."
            );
            return;
        }

        try {
            setPreviewLoading(true);
            setPreviewError("");
            setDatasetPreview(null);

            const data = await previewTrainingCsv(trainingSource);
            setDatasetPreview(data);
        } catch (err) {
            console.error(err);
            const msg =
                err.response?.data?.message || "Failed to load training dataset preview.";
            setPreviewError(msg);
        } finally {
            setPreviewLoading(false);
        }
    };

    const trainedDateTime = useMemo(() => {
        const t = info?.trained_at;
        if (!t) return { date: "—", time: "—" };

        const s = String(t);
        if (s.includes("T")) {
            const [d, rest] = s.split("T");
            const time = rest.replace("Z", "").slice(0, 8);
            return { date: d, time: `${time} UTC` };
        }
        if (s.includes(" ")) {
            const [d, time] = s.split(" ");
            return { date: d, time: time ? `${time} UTC` : "—" };
        }
        return { date: s, time: "—" };
    }, [info?.trained_at]);

    const copyVersion = async () => {
        const v = info?.version || "";
        if (!v) return;
        try {
            await navigator.clipboard.writeText(v);
        } catch {
            // silent
        }
    };

    return (
        <div className="max-w-[1600px] mx-auto font-san">
            {/* INLINE NAVBAR / BREADCRUMB */}
            <div className="border-b border-slate-200 bg-white px-6 py-3">
                <div className="text-sm text-slate-500 font-medium">
                    / ML Model &amp; Training
                </div>
            </div>

            {/* Page header */}
            <div className="flex items-start justify-between p-4">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold text-slate-900">ML Model &amp; Training</h1>
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
                            v2.4
                        </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                        Manage retraining, deployment, and versioning of the CLO risk prediction model.
                    </p>
                </div>
            </div>

            {error && (
                <div className="rounded-md bg-red-100 text-red-700 px-3 py-2 text-sm border border-red-200">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="animate-pulse text-sm text-slate-500">
                    Loading model information...
                </div>
            ) : info ? (
                <div className="space-y-6 w-[98%] mx-auto m-4">
                    {/* Active Model Status card */}
                    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                        <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />

                        <div className="px-6 py-5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="h-11 w-11 rounded-xl bg-emerald-100 flex items-center justify-center">
                                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900">
                                        Active Model Status
                                    </h2>
                                    <p className="text-sm text-slate-500">
                                        Currently serving predictions
                                    </p>
                                </div>
                            </div>

                            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-emerald-600 text-white shadow-sm">
                                <span className="h-2 w-2 rounded-full bg-white/90" />
                                Live Production
                            </span>
                        </div>

                        <div className="px-6 pb-6">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                <div className="lg:col-span-5 space-y-6">
                                    <div>
                                        <div className="text-xs font-bold tracking-widest text-indigo-600">
                                            VERSION IDENTITY
                                        </div>

                                        <div className="mt-2 flex items-center gap-2">
                                            <div className="flex-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-sm text-indigo-700">
                                                {info.version || "unknown"}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={copyVersion}
                                                className="h-10 w-10 rounded-lg border border-indigo-200 bg-white hover:bg-slate-50 flex items-center justify-center"
                                                title="Copy version"
                                            >
                                                <Copy className="h-4 w-4 text-indigo-600" />
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-xs font-bold tracking-widest text-indigo-600">
                                            TRAINING TIMESTAMP
                                        </div>

                                        <div className="mt-2 rounded-xl border border-slate-200 bg-white px-4 py-4">
                                            <div className="flex items-center gap-3 text-sm text-slate-700">
                                                <CalendarDays className="h-4 w-4 text-slate-400" />
                                                <span className="font-medium">{trainedDateTime.date}</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-sm text-slate-700 mt-2">
                                                <Clock className="h-4 w-4 text-slate-400" />
                                                <span className="font-medium">{trainedDateTime.time}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <MetricTile
                                        title="AUC-ROC"
                                        value={safeToFixed(info.auc_roc, 3)}
                                        barValue={typeof info.auc_roc === "number" ? info.auc_roc : null}
                                        theme="blue"
                                    />
                                    <MetricTile
                                        title="AVG PRECISION"
                                        value={safeToFixed(info.average_precision, 3)}
                                        barValue={
                                            typeof info.average_precision === "number"
                                                ? info.average_precision
                                                : null
                                        }
                                        theme="purple"
                                    />
                                    <MetricTile
                                        title="THRESHOLD"
                                        value={safeToFixed(info.threshold, 2)}
                                        subtitle="Standard cut-off"
                                        barValue={typeof info.threshold === "number" ? info.threshold : null}
                                        theme="orange"
                                        barMax={1}
                                    />
                                    <MetricTile
                                        title="FEATURES"
                                        value={info.feature_count ?? "N/A"}
                                        subtitle="Input variables"
                                        theme="green"
                                        hideBar
                                    />
                                </div>

                                <div className="lg:col-span-12 mt-2 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                                    <div className="lg:col-span-5">
                                        <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-orange-100 flex items-center justify-center">
                                                <AlertTriangle className="h-5 w-5 text-orange-600" />
                                            </div>
                                            <div className="text-sm">
                                                <span className="text-orange-700 font-semibold">
                                                    Early warning mode:
                                                </span>{" "}
                                                <span className="text-orange-700 font-semibold">
                                                    {info.early_warning ? "Enabled" : "Disabled"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-7 flex justify-start lg:justify-end gap-3">
                                        <button
                                            onClick={handleReload}
                                            disabled={reloadLoading}
                                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
                                        >
                                            <RotateCw className="h-4 w-4" />
                                            {reloadLoading ? "Reloading..." : "Reload active model"}
                                        </button>

                                        <button
                                            onClick={handleRetrain}
                                            disabled={retraining}
                                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            <Wrench className="h-4 w-4 text-slate-700" />
                                            {retraining ? "Retraining..." : "Retrain"}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {showRetrainPanel && (
                                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="text-sm font-semibold text-slate-900">
                                                Retrain model with new data
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">
                                                Choose how to prepare the training dataset. This operation may take time depending on data size.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-4 space-y-3 text-sm">
                                        <label className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="trainingSource"
                                                value="existing"
                                                checked={trainingSource === "existing"}
                                                onChange={() => {
                                                    setTrainingSource("existing");
                                                    setPreviewError("");
                                                    setDatasetPreview(null);
                                                }}
                                            />
                                            <span className="text-slate-800">Use existing CSV file on the server</span>
                                        </label>

                                        <label className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="trainingSource"
                                                value="upload"
                                                checked={trainingSource === "upload"}
                                                onChange={() => {
                                                    setTrainingSource("upload");
                                                    setPreviewError("");
                                                    setDatasetPreview(null);
                                                }}
                                            />
                                            <span className="text-slate-800">Upload a CSV file manually</span>
                                        </label>

                                        {trainingSource === "upload" && (
                                            <div className="pl-7">
                                                <input
                                                    type="file"
                                                    accept=".csv,text/csv"
                                                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                                                    className="text-xs"
                                                />
                                                <p className="text-[11px] text-slate-500 mt-2">
                                                    Expected columns: student_id, course_id, clo_id, one or more numeric feature columns, and clo_achieved (0 or 1).
                                                </p>
                                            </div>
                                        )}

                                        <label className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="trainingSource"
                                                value="db"
                                                checked={trainingSource === "db"}
                                                onChange={() => {
                                                    setTrainingSource("db");
                                                    setPreviewError("");
                                                    setDatasetPreview(null);
                                                }}
                                            />
                                            <span className="text-slate-800">Generate training data from database</span>
                                        </label>
                                    </div>

                                    <div className="mt-5 flex flex-wrap gap-3">
                                        <button
                                            onClick={handleConfirmRetrain}
                                            disabled={retraining}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                                        >
                                            {retraining ? "Starting..." : "Start retraining"}
                                        </button>

                                        <button
                                            onClick={() => {
                                                setShowRetrainPanel(false);
                                                setUploadFile(null);
                                                setDatasetPreview(null);
                                                setPreviewError("");
                                            }}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-100"
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handlePreviewDataset}
                                            disabled={previewLoading}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-950 disabled:opacity-50"
                                        >
                                            {previewLoading ? "Preparing preview..." : "Preview training dataset"}
                                        </button>
                                    </div>

                                    {previewError && (
                                        <div className="mt-4 rounded-xl bg-red-50 text-red-700 px-4 py-3 text-xs border border-red-200">
                                            {previewError}
                                        </div>
                                    )}

                                    {datasetPreview && datasetPreview.ok && (
                                        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-[11px] max-h-64 overflow-auto">
                                            <div className="mb-2">
                                                <div className="font-semibold text-slate-900">
                                                    Training dataset preview
                                                </div>
                                                <div className="text-slate-500">
                                                    Mode: {datasetPreview.mode} <br />
                                                    File: {datasetPreview.path || ""} <br />
                                                    Total non-empty lines: {datasetPreview.totalLines}
                                                </div>
                                            </div>

                                            <div className="mt-3">
                                                <div className="font-semibold mb-1 text-slate-900">Header</div>
                                                <pre className="bg-slate-50 rounded-lg px-3 py-2 overflow-auto border border-slate-200">
                                                    {datasetPreview.header}
                                                </pre>
                                            </div>

                                            {datasetPreview.preview && datasetPreview.preview.length > 0 && (
                                                <div className="mt-3">
                                                    <div className="font-semibold mb-1 text-slate-900">First rows</div>
                                                    <pre className="bg-slate-50 rounded-lg px-3 py-2 overflow-auto border border-slate-200">
                                                        {datasetPreview.preview.join("\n")}
                                                    </pre>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {retrainResult && (
                                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs max-h-72 overflow-auto">
                                    {(() => {
                                        const statusOk =
                                            retrainResult.ok === true && retrainResult.exitCode === 0
                                                ? true
                                                : retrainResult.ok === true &&
                                                    retrainResult.exitCode === undefined
                                                    ? true
                                                    : false;

                                        const sourceDescription = renderSourceDescription(retrainResult.source);

                                        return (
                                            <>
                                                <div className="mb-2">
                                                    <span className="font-semibold text-slate-900">
                                                        Overall status:
                                                    </span>{" "}
                                                    <span className={statusOk ? "text-emerald-700" : "text-red-700"}>
                                                        {statusOk
                                                            ? "Model retraining completed successfully."
                                                            : "Model retraining did not complete successfully."}
                                                    </span>
                                                </div>

                                                {sourceDescription && (
                                                    <p className="text-[11px] text-slate-500 mb-2">
                                                        {sourceDescription}
                                                    </p>
                                                )}

                                                {typeof retrainResult.exitCode === "number" && (
                                                    <p className="text-[11px] text-slate-500 mb-2">
                                                        Exit code reported by training script: {retrainResult.exitCode}
                                                    </p>
                                                )}

                                                {retrainResult.message && (
                                                    <div className="mb-2">
                                                        <span className="font-semibold text-slate-900">
                                                            Backend message:
                                                        </span>{" "}
                                                        {retrainResult.message}
                                                    </div>
                                                )}

                                                {retrainResult.stdout && (
                                                    <>
                                                        <div className="mt-3 font-semibold text-slate-900">
                                                            Trainer output (stdout):
                                                        </div>
                                                        <pre className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-auto">
                                                            {retrainResult.stdout}
                                                        </pre>
                                                    </>
                                                )}

                                                {retrainResult.stderr && (
                                                    <>
                                                        <div className="mt-3 font-semibold text-slate-900">
                                                            Trainer warnings / errors (stderr):
                                                        </div>
                                                        <pre className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-auto">
                                                            {retrainResult.stderr}
                                                        </pre>
                                                    </>
                                                )}
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>

                        {/* Model Versions History */}
                        <div className="max-w-[1400px] mx-auto w-[99%] m-4">
                            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                                <div className="px-6 py-5 border-b border-slate-200">
                                    <h2 className="text-lg font-semibold text-slate-900">
                                        Model Versions History
                                    </h2>
                                    <p className="text-sm text-slate-500 mt-1">
                                        Comprehensive log of trained iterations available for deployment.
                                    </p>
                                </div>

                                {versions.length === 0 ? (
                                    <div className="px-6 py-6 text-sm text-slate-500">
                                        No model versions found in artifacts folder.
                                    </div>
                                ) : (
                                    <>
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full text-sm">
                                                <thead>
                                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs">
                                                        <th className="text-left px-6 py-3 tracking-widest">VERSION ID</th>
                                                        <th className="text-left px-6 py-3 tracking-widest">TRAINED AT</th>
                                                        <th className="text-center px-6 py-3 tracking-widest">AUC</th>
                                                        <th className="text-center px-6 py-3 tracking-widest">
                                                            AVG<br />PRECISION
                                                        </th>
                                                        <th className="text-center px-6 py-3 tracking-widest">FEATURES</th>
                                                        <th className="text-center px-6 py-3 tracking-widest">STATUS</th>
                                                        <th className="text-right px-6 py-3 tracking-widest"> </th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {versions.map((v) => {
                                                        const isActive = !!v.is_active;
                                                        const isBusy = switchingId === v.id;
                                                        return (
                                                            <tr
                                                                key={v.id}
                                                                className={
                                                                    isActive
                                                                        ? "bg-indigo-50/40 border-b border-slate-200"
                                                                        : "border-b border-slate-200"
                                                                }
                                                            >
                                                                <td className="px-6 py-4">
                                                                    <div className="flex items-center gap-3">
                                                                        <span
                                                                            className={
                                                                                isActive
                                                                                    ? "h-2.5 w-2.5 rounded-full bg-indigo-600"
                                                                                    : "h-2.5 w-2.5 rounded-full bg-slate-300"
                                                                            }
                                                                        />
                                                                        <span
                                                                            className={
                                                                                isActive
                                                                                    ? "font-mono text-indigo-700 text-xs font-semibold"
                                                                                    : "font-mono text-slate-700 text-xs"
                                                                            }
                                                                        >
                                                                            {v.id}
                                                                        </span>
                                                                    </div>
                                                                </td>

                                                                <td className="px-6 py-4 text-slate-700">
                                                                    {v.info.trained_at}
                                                                </td>

                                                                <td className="px-6 py-4 text-center">
                                                                    <span className="inline-flex items-center justify-center min-w-[68px] px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                                                                        {safeToFixed(v.info.auc_roc, 3)}
                                                                    </span>
                                                                </td>

                                                                <td className="px-6 py-4 text-center">
                                                                    <span className="inline-flex items-center justify-center min-w-[68px] px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                                                                        {safeToFixed(v.info.average_precision, 3)}
                                                                    </span>
                                                                </td>

                                                                <td className="px-6 py-4 text-center text-slate-700">
                                                                    {v.info.feature_count}
                                                                </td>

                                                                <td className="px-6 py-4 text-center">
                                                                    {isActive ? (
                                                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                                                                            Active
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-slate-400">-</span>
                                                                    )}
                                                                </td>

                                                                <td className="px-6 py-4 text-right">
                                                                    {!isActive && (
                                                                        <button
                                                                            onClick={() => handleSwitch(v.id)}
                                                                            disabled={!!switchingId || isBusy}
                                                                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
                                                                        >
                                                                            {isBusy ? "Switching..." : "Use"}
                                                                        </button>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="px-6 py-4 flex items-center justify-between text-xs text-slate-500">
                                            <span>
                                                Showing 1-{versions.length} of {versions.length} results
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700"
                                                    aria-label="Previous"
                                                >
                                                    <ChevronLeft className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700"
                                                    aria-label="Next"
                                                >
                                                    <ChevronRight className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ✅ Switch confirmation modal (in-page, no browser confirm) */}
                    {showSwitchModal && (
                        <div className="fixed inset-0 z-[80] flex items-center justify-center">
                            {/* overlay */}
                            <div
                                className="absolute inset-0 bg-black/40"
                                onClick={cancelSwitch}
                            />
                            {/* modal */}
                            <div className="relative w-[92%] max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                                <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
                                <div className="p-5">
                                    <div className="text-base font-semibold text-slate-900">
                                        Switch active model?
                                    </div>
                                    <p className="text-sm text-slate-500 mt-1">
                                        This will set the following model version as the active one:
                                    </p>

                                    <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-xs text-indigo-700">
                                        {pendingSwitchId || "—"}
                                    </div>

                                    <div className="mt-5 flex items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={cancelSwitch}
                                            disabled={!!switchingId}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={confirmSwitch}
                                            disabled={!!switchingId}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                                        >
                                            {switchingId ? "Switching..." : "Confirm switch"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="text-sm text-slate-500">No active model info available.</div>
            )}
        </div>
    );
}

/**
 * Metric tile matching mockup:
 * - pastel bg
 * - colored label
 * - big number
 * - small progress bar
 */
function MetricTile({ title, value, subtitle, theme, barValue, barMax = 1, hideBar }) {
    const themeStyles = {
        blue: {
            card: "bg-sky-50 border-sky-200",
            title: "text-sky-700",
            bar: "bg-sky-500",
            track: "bg-sky-100",
        },
        purple: {
            card: "bg-violet-50 border-violet-200",
            title: "text-violet-700",
            bar: "bg-violet-500",
            track: "bg-violet-100",
        },
        orange: {
            card: "bg-amber-50 border-amber-200",
            title: "text-amber-700",
            bar: "bg-amber-500",
            track: "bg-amber-100",
        },
        green: {
            card: "bg-emerald-50 border-emerald-200",
            title: "text-emerald-700",
            bar: "bg-emerald-500",
            track: "bg-emerald-100",
        },
    };

    const s = themeStyles[theme] || themeStyles.blue;

    const pct = (() => {
        if (hideBar) return 0;
        if (typeof barValue !== "number") return 0;
        const max = typeof barMax === "number" && barMax > 0 ? barMax : 1;
        const p = Math.max(0, Math.min(1, barValue / max));
        return Math.round(p * 100);
    })();

    return (
        <div className={`rounded-2xl border ${s.card} p-4`}>
            <div className={`text-xs font-bold tracking-widest ${s.title}`}>{title}</div>
            <div className="mt-3 text-3xl font-bold text-slate-900">{value}</div>
            {subtitle && <div className="mt-1 text-xs text-slate-500">{subtitle}</div>}

            {!hideBar && (
                <div className={`mt-4 h-2 rounded-full ${s.track} overflow-hidden`}>
                    <div className={`h-full ${s.bar}`} style={{ width: `${pct}%` }} />
                </div>
            )}
        </div>
    );
}
