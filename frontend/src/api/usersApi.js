import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true, // so cookies (JWT) are sent
});

const API_BASE = "/users";

// GET list with search + pagination
export const fetchUsers = async (params) => {
  const res = await api.get(API_BASE, { params });
  return res.data;
};

// GET by ID
export const fetchUserById = async (id) => {
  const res = await api.get(`${API_BASE}/${id}`);
  return res.data;
};

// CREATE user
export const createUser = async (data) => {
  const res = await api.post(API_BASE, data);
  return res.data;
};

// UPDATE user
export const updateUser = async (id, data) => {
  const res = await api.put(`${API_BASE}/${id}`, data);
  return res.data;
};

// DELETE user
export const deleteUser = async (id) => {
  const res = await api.delete(`${API_BASE}/${id}`);
  return res.data;
};

// Get next userId
export const getNextUserId = async (role) => {
  const res = await api.get(`${API_BASE}/next-userid`, {
    params: { role },
  });
  return res.data;
};

// Check unique
export const checkUnique = async (field, value, excludeId) => {
  const res = await api.get(`${API_BASE}/check-unique`, {
    params: { field, value, excludeId },
  });
  return res.data;
};
