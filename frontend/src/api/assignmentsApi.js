import http from "./http";

export const listAssignments = async (params = {}) => {
  const res = await http.get("/assignments", { params });
  return res.data;
};

export const assignInstructor = async (payload) => {

  const res = await http.post("/assignments", payload);
  return res.data;
};

export const unassignInstructor = async (payload) => {
  const res = await http.delete("/assignments", { data: payload });
  return res.data;
};

