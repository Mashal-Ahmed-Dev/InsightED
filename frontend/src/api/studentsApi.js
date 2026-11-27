// import axios from "axios";

// const API_BASE_URL = "http://localhost:5000/api";

// export const getStudents = async (params = {}) => {
//   const response = await axios.get(`${API_BASE_URL}/students`, { params });
//   return response.data;
// };

// export const createStudent = async (studentData) => {
//   const response = await axios.post(`${API_BASE_URL}/students`, studentData);
//   return response.data;
// };

// export const updateStudent = async (id, studentData) => {
//   const response = await axios.put(`${API_BASE_URL}/students/${id}`, studentData);
//   return response.data;
// };

// export const deleteStudent = async (id) => {
//   const response = await axios.delete(`${API_BASE_URL}/students/${id}`);
//   return response.data;
// };
import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

export const getStudents = async (params = {}) => {
  const response = await axios.get(`${API_BASE_URL}/students`, { params });
  return response.data;
};

export const createStudent = async (studentData) => {
  const response = await axios.post(`${API_BASE_URL}/students`, studentData);
  return response.data;
};

export const updateStudent = async (id, studentData) => {
  const response = await axios.put(`${API_BASE_URL}/students/${id}`, studentData);
  return response.data;
};

export const deleteStudent = async (id) => {
  const response = await axios.delete(`${API_BASE_URL}/students/${id}`);
  return response.data;
};

// ⭐ NEW: Bulk Upload (CSV + Excel)
export const bulkUploadStudents = async (formData) => {
  const response = await axios.post(
    `${API_BASE_URL}/students/bulk`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};
