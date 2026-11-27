import http from "./http";

export const teacherReportsApi = {
  getObeReport(courseId) {
    return http
      .get(`/teacher/reports/obe/${courseId}`)
      .then((res) => res.data);
  },
};
