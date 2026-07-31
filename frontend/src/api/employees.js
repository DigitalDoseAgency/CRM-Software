import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

// Reliable source of "who am I" - avoids depending on whatever might or
// might not be sitting in localStorage under a guessed key.
export const getCurrentUser = () => axios.get(`${BASE}/auth/me`, authHeaders());

export const getEmployees = () => axios.get(`${BASE}/users/employees`, authHeaders());
export const getEmployeeProfile = (employeeId) => {
  return axios.post(
    `${BASE}/employees/profile`, 
    { employee_id: employeeId }, // The ID is hidden here in the body payload
    authHeaders()
  );
};
export const getMyLeaves = () => axios.get(`${BASE}/leaves/my-history`, authHeaders());

// Fetch the attendance records for a specific employee, year, and month
export const getAttendance = (employeeId, year, month) => {
  return axios.post(
    `${BASE}/attendance/history`, 
    { 
      target_employee_id: employeeId, 
      year: year, 
      month: month 
    }, 
    authHeaders()
  );
};
// Mark today's attendance (Backend will check the time to see if they are late)
export const markAttendance = (employeeId) => {
  return axios.post(`${BASE}/attendance/mark`, { user_id: employeeId }, authHeaders());
};
export const getAllAttendance = () => {
  return axios.get(`${BASE}/attendance/all`, authHeaders());
};

export const getEmployeeTasks = (employeeId) => {
  return axios.post(`${BASE}/tasks/employee`, { employee_id: employeeId }, authHeaders());
};

// Fetch all documents for this employee
// (Was previously calling /documents/${employeeId}, which is actually the
// single-document-by-id route, not an employee lookup - fixed to use the
// correct by-employee endpoint.)
export const getEmployeeDocuments = (employeeId) => {
  return axios.get(`${BASE}/documents/employee/${employeeId}`, authHeaders());
};

// Upload a new document (Requires FormData!)
export const uploadDocument = (employeeId, documentName, file) => {
  const formData = new FormData();
  formData.append("employee_id", employeeId);
  formData.append("document_name", documentName);
  formData.append("file", file);

  return axios.post(`${BASE}/documents/upload`, formData, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });
};