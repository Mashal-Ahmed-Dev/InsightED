
// frontend/src/api/coursesApi.js
import http from "./http";

export const getCourses = async (params = {}) => {
  try {
    const res = await http.get("/courses", { params });
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

export const createCourse = async (data) => {
  try {
    const res = await http.post("/courses", data);
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

export const updateCourse = async (id, data) => {
  try {
    const res = await http.put(`/courses/${id}`, data);
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

export const deleteCourse = async (id) => {
  try {
    const res = await http.delete(`/courses/${id}`);
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

/**
 * Bulk upload courses (CSV / Excel)
 *
 * Expects a FormData instance with:
 *   formData.append("file", fileObject);
 *
 * Backend route:
 *   POST /courses/bulk
 *   - Protected by requireAuth & requireRole("admin")
 *   - Uses multer.single("file")
 */
export const bulkUploadCourses = async (formData) => {
  try {
    const res = await http.post("/courses/bulk", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  } catch (error) {
    return (
      error.response?.data || {
        ok: false,
        message: "Network error",
      }
    );
  }
};
