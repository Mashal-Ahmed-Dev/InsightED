// frontend/src/api/studentDashboardApi.js
import http from "./http";

// Get the logged-in student's courses
export const getMyCourses = async (category = "All") => {
  const res = await http.get("/students/me/courses", {
    params: { category },
  });
  return res.data; // { ok, data: [courses] }
};

export const getMyAttendanceForCourse = async (courseId) => {
  const res = await http.get(`/students/me/courses/${courseId}/attendance`);
  return res.data; // { ok, data: { summary, records } }
};

export const getMyMarksForCourse = async (courseId) => {
  const res = await http.get(`/students/me/courses/${courseId}/marks`);
  return res.data; // { ok, data: { rows, summary } }
};

export const getMyObeReportForCourse = async (courseId) => {
  const res = await http.get(`/students/me/courses/${courseId}/obe`);
  return res.data; // { ok, data: { courseId, clos: [...] } }
};
