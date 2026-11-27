import http from "./http";

export const getClos = async (courseId) => {
  try {
    const res = await http.get(`/courses/${courseId}/clos`);
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

export const createClo = async (courseId, data) => {
  try {
    const res = await http.post(`/courses/${courseId}/clos`, data);
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

export const updateClo = async (courseId, cloId, data) => {
  try {
    const res = await http.put(`/courses/${courseId}/clos/${cloId}`, data);
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};

export const deleteClo = async (courseId, cloId, type) => {
  try {
    const res = await http.delete(`/courses/${courseId}/clos/${cloId}`, { data: { type } });
    return res.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
};
