import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true, // so cookies (JWT) are sent
});

const API_BASE = "/programs";

// GET list with search
export const fetchPrograms = async (params) => {
  const res = await api.get(API_BASE, { params });
  return res.data;
};

// CREATE program
export const createProgram = async (data) => {
  const res = await api.post(API_BASE, data);
  return res.data;
};

// UPDATE program
export const updateProgram = async (id, data) => {
  const res = await api.put(`${API_BASE}/${id}`, data);
  return res.data;
};

// DELETE program
export const deleteProgram = async (id) => {
  const res = await api.delete(`${API_BASE}/${id}`);
  return res.data;
};

// GET dropdown data
export const fetchProgramDropdown = async () => {
  const res = await api.get(`${API_BASE}/dropdown`);
  return res.data;
};

// GET distinct departments
export const fetchDepartments = async () => {
  const res = await api.get(`${API_BASE}/departments`);
  return res.data;
};
