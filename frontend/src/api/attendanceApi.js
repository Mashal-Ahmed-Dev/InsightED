import http from "./http";
export const listAttendanceDays = async (courseId, params = {}) => {
  const res = await http.get("/attendance/days", {
    params: { courseId, ...params },
  });
  return res.data;
};


export const getAttendanceSheet = async (courseId, date) => {
  const res = await http.get("/attendance/sheet", {
    params: { courseId, date },
  });
  return res.data;
};

export const saveAttendanceSheet = async ({
  courseId,
  date,
  classType,
  startTime,
  endTime,
  description,
  rows,
  updatedBy
}) => {
  const res = await http.post("/attendance/sheet", {
    courseId,
    date,
    classType,
    startTime,
    endTime,
    description,
    rows,
    ...(updatedBy ? { updatedBy } : {}),
  });
  return res.data;
};

// Update a single student's row for a given day
export const patchAttendanceRow = async ({ courseId, date, studentId, status, note, updatedBy }) => {
  const res = await http.patch("/attendance/sheet/row", {
    courseId,
    date,
    studentId,
    ...(status != null ? { status } : {}),
    ...(note != null ? { note } : {}),
    ...(updatedBy ? { updatedBy } : {}),
  });
  return res.data; // { ok, data }
};

// Delete a saved sheet for a given day
export const deleteAttendanceSheet = async (courseId, date) => {
  const res = await http.delete("/attendance/sheet", {
    data: { courseId, date },
  });
  return res.data; // { ok, message }
};

// Download attendance template CSV for bulk upload
export const downloadAttendanceTemplate = async (courseId) => {
  const res = await http.get("/attendance/template", {
    params: { courseId },
    responseType: "blob",
  });
  return res.data;
};

// Bulk upload attendance from CSV file
export const bulkUploadAttendance = async (formData) => {
  const res = await http.post("/attendance/bulk-upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
};
