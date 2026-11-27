// // frontend/src/api/assessmentScoresApi.js
// import http from "./http";

// // GET scores for a course+component
// export const getScores = async ({ courseId, componentId }) => {
//   const res = await http.get("/assessment-scores", { params: { courseId, componentId } });
//   return res.data; // { ok, data: [{studentId, score}] }
// };

// // BULK upsert scores [{ studentId, courseId, componentId, score }]
// export const saveScoresBulk = async (rows) => {
//   const res = await http.post("/assessment-scores/bulk", { rows });
//   return res.data; // { ok, data }
// };
// export const updateScore = async (id, score) => {
//   const res = await http.put(`/assessment-scores/${id}`, { score });
//   return res.data; // { ok, data }
// };

// export const deleteScore = async (id) => {
//   const res = await http.delete(`/assessment-scores/${id}`);
//   return res.data; 
// };

// export const deleteScoreOne = async ({ courseId, componentId, studentId }) => {
//   const res = await http.delete("/assessment-scores/one", {
//     data: { courseId, componentId, studentId },
//   });
//   return res.data;
// };

// frontend/src/api/assessmentScoresApi.js
import http from "./http";

// GET scores for a course+component
export const getScores = async ({ courseId, componentId }) => {
  const res = await http.get("/assessment-scores", { params: { courseId, componentId } });
  return res.data; // { ok, data: [{studentId, score}] }
};

// GET students for a course (with optional existing marks for an assessment)
export const getCourseStudents = async (courseId, assessmentName = null) => {
  const params = assessmentName ? { assessmentName } : {};
  const res = await http.get(`/courses/${courseId}/students`, { params });
  return res.data; // { ok, data: [{studentId, name, userId (regNumber), username, mark?}] }
};

// GET students with existing marks for a specific assessment
export const getStudentsWithMarks = async (courseId, assessmentName) => {
  const res = await http.get(`/courses/${courseId}/students-with-marks`, {
    params: { assessmentName }
  });
  return res.data; // { ok, data: [{studentId, name, userId (regNumber), username, mark}], componentId }
};

// BULK upsert scores [{ studentId, courseId, componentId, score }]
export const saveScoresBulk = async (rows) => {
  const res = await http.post("/assessment-scores/bulk", { rows });
  return res.data; // { ok, data }
};

export const updateScore = async (id, score) => {
  const res = await http.put(`/assessment-scores/${id}`, { score });
  return res.data; // { ok, data }
};

export const deleteScore = async (id) => {
  const res = await http.delete(`/assessment-scores/${id}`);
  return res.data;
};

export const deleteScoreOne = async ({ courseId, componentId, studentId }) => {
  const res = await http.delete("/assessment-scores/one", {
    data: { courseId, componentId, studentId },
  });
  return res.data;
};