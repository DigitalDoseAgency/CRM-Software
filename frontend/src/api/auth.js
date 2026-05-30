import axios from "axios";

const API = axios.create({
  // Use localhost so origin matches backend CORS (backend allows http://localhost:3000)
  baseURL: "http://localhost:5000/api/auth",
});

// REGISTER
export const registerUser = (data) => API.post("/register", data);

// LOGIN
export const loginUser = (data) => API.post("/login", data);