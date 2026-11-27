
import http from "./http";

export const listEnrollments = async (params = {}) => {
  const res = await http.get("/enrollments", { params });
  return res.data;
};

export const enrollStudent = async ({ studentId, courseId }) => {
  const res = await http.post("/enrollments/enroll", { studentId, courseId });
  return res.data;
};

export const unenrollStudent = async ({ studentId, courseId }) => {
  const res = await http.post("/enrollments/unenroll", { studentId, courseId });
  return res.data;
};

// Bulk enroll students via CSV / Excel
export const bulkEnrollStudents = async (formData) => {
  const res = await http.post("/enrollments/bulk", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
};
