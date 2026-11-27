// src/api/authApi.js
import axios from "axios";

// Set baseURL to my backend
const api = axios.create({
  baseURL: "http://localhost:5000/api", // adjust port if different
  withCredentials: true, // so cookies (JWT) are sent
});

export const loginUser = async (username, password) => {
  try {
    const response = await api.post("/auth/login", { username, password });
    // Store token in localStorage for header-based auth
    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
    }
    return response.data; // { message, user, token }
  } catch (error) {
    throw error.response?.data || { message: "Login failed" };
  }
};
