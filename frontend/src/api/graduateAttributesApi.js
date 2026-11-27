import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true,
});

const BASE = "/graduate-attributes";

export const fetchDepartments = async () =>
  (await api.get(`${BASE}/departments`)).data;

export const fetchGraduateAttributes = async (department) =>
  (await api.get(BASE, { params: { department } })).data;

export const createGraduateAttribute = async (data) =>
  (await api.post(BASE, data)).data;

export const updateGraduateAttribute = async (id, data) =>
  (await api.put(`${BASE}/${id}`, data)).data;

export const deleteGraduateAttribute = async (id) =>
  (await api.delete(`${BASE}/${id}`)).data;
