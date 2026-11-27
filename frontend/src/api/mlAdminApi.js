
// import http from "./http";

// export function fetchModelInfo() {
//   return http.get("/admin/ml/model-info").then((res) => res.data);
// }

// export function fetchModelVersions() {
//   return http.get("/admin/ml/model-versions").then((res) => res.data);
// }

// // source: "existing" | "upload" | "db"
// // file: File object (only when source === "upload")
// export function retrainModel({ source = "existing", file = null } = {}) {
//   const formData = new FormData();
//   formData.append("mode", source);
//   if (source === "upload" && file) {
//     formData.append("file", file);
//   }

//   return http
//     .post("/admin/ml/model-retrain", formData, {
//       headers: { "Content-Type": "multipart/form-data" },
//     })
//     .then((res) => res.data);
// }

// export function reloadModel() {
//   return http.post("/admin/ml/model-reload").then((res) => res.data);
// }

// export function switchModelVersion(versionId) {
//   return http
//     .post("/admin/ml/model-switch", { versionId })
//     .then((res) => res.data);
// }
// src/api/mlAdminApi.js
import http from "./http";

export function fetchModelInfo() {
  return http.get("/admin/ml/model-info").then((res) => res.data);
}

export function fetchModelVersions() {
  return http.get("/admin/ml/model-versions").then((res) => res.data);
}

// source: "existing" | "upload" | "db"
// file: File object (only when source === "upload")
export function retrainModel({ source = "existing", file = null } = {}) {
  const formData = new FormData();
  // backend expects "mode"
  formData.append("mode", source);

  if (source === "upload" && file) {
    formData.append("file", file);
  }

  return http
    .post("/admin/ml/model-retrain", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);
}

export function reloadModel() {
  return http.post("/admin/ml/model-reload").then((res) => res.data);
}

export function switchModelVersion(versionId) {
  return http
    .post("/admin/ml/model-switch", { versionId })
    .then((res) => res.data);
}

// NEW: preview training CSV for a given source
// source: "existing" | "db" | "upload"
export function previewTrainingCsv(source = "existing") {
  return http
    .get("/admin/ml/training-csv-preview", {
      params: { mode: source }, // backend expects "mode" query param
    })
    .then((res) => res.data);
}
