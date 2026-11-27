
import http from "./http";


export const listComponents = async (courseId) => {
  const res = await http.get("/assessment-components", { params: { courseId } });
  return res.data; 
};


export const createComponent = async (payload) => {
  
  const res = await http.post("/assessment-components", payload);
  return res.data; 
};

// update a component
export const updateComponent = async (id, payload) => {
  const res = await http.put(`/assessment-components/${id}`, payload);
  return res.data; 
};


export const deleteComponent = async (id) => {
  const res = await http.delete(`/assessment-components/${id}`);
  return res.data; 
};


export const applyPreset = async ({ courseId, preset }) => {
  const res = await http.post("/assessment-components/bootstrap", { courseId, preset });
  return res.data; 
};


export const bootstrapComponents = async (courseId, preset) => {
  const res = await http.post("/assessment-components/bootstrap", { courseId, preset });
  return res.data; 
};
