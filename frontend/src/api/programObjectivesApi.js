import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true,
});

const BASE = "/program-objectives";

export const fetchDepartments = async () =>
  (await api.get(`${BASE}/departments`)).data;

export const fetchProgramObjectives = async (department) =>
  (await api.get(`${BASE}/${encodeURIComponent(department)}`)).data;

export const createProgramObjective = async (data) =>
  (await api.post(BASE, data)).data;

export const updateProgramObjective = async (poId, data) =>
  (await api.put(`${BASE}/${poId}`, data)).data;

export const deleteProgramObjective = async (poId) =>
  (await api.delete(`${BASE}/${poId}`)).data;
