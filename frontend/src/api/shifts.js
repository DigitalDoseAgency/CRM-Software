import api from "./axiosConfig"; // Import the shared instance

export const getShifts = async () => {
  const res = await api.get("/api/shifts");
  return res.data;
};