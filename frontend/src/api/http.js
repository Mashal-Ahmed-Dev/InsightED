
import axios from "axios";

const http = axios.create({
  baseURL: "http://localhost:5000/api", // backend server
  // Removed withCredentials; using headers for auth
});

// Add request interceptor to include token in Authorization header
http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default http;
