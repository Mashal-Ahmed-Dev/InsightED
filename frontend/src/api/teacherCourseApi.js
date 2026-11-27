import http from "./http";

export const teacherCourseApi = {
  getMyCourses() {
    return http
      .get("/teachers/me/courses", { params: { category: "All" } })
      .then((res) => res.data);
  },
};
