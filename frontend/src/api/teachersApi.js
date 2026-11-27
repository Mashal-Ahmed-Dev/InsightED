import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

export const getTeachers = async (params = {}) => {
  const response = await axios.get(`${API_BASE_URL}/teachers`, { params });
  return response.data;
};

export const createTeacher = async (teacherData) => {
  const response = await axios.post(`${API_BASE_URL}/teachers`, teacherData);
  return response.data;
};

export const updateTeacher = async (id, teacherData) => {
  const response = await axios.put(`${API_BASE_URL}/teachers/${id}`, teacherData);
  return response.data;
};

export const deleteTeacher = async (id) => {
  const response = await axios.delete(`${API_BASE_URL}/teachers/${id}`);
  return response.data;
};

// ⭐ NEW: bulk upload teachers (CSV / Excel)
export const bulkUploadTeachers = async (formData) => {
  const response = await axios.post(
    `${API_BASE_URL}/teachers/bulk`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};
