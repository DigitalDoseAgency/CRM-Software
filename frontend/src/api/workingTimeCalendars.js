import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getWorkingTimeCalendars = ()         => axios.get(`${BASE}/working-time-calendars`, authHeaders());
export const getWorkingTimeCalendar  = (id)       => axios.get(`${BASE}/working-time-calendars/${id}`, authHeaders());
export const createWorkingTimeCalendar = (data)   => axios.post(`${BASE}/working-time-calendars`, data, authHeaders());
export const updateWorkingTimeCalendar = (id, data) => axios.put(`${BASE}/working-time-calendars/${id}`, data, authHeaders());
export const deleteWorkingTimeCalendar = (id)     => axios.delete(`${BASE}/working-time-calendars/${id}`, authHeaders());

export const addException    = (calendarId, data) => axios.post(`${BASE}/working-time-calendars/${calendarId}/exceptions`, data, authHeaders());
export const deleteException = (calendarId, exceptionId) =>
  axios.delete(`${BASE}/working-time-calendars/${calendarId}/exceptions/${exceptionId}`, authHeaders());

export const addCalendarTeam    = (calendarId, teamId) => axios.post(`${BASE}/working-time-calendars/${calendarId}/teams/${teamId}`, {}, authHeaders());
export const removeCalendarTeam = (calendarId, teamId) => axios.delete(`${BASE}/working-time-calendars/${calendarId}/teams/${teamId}`, authHeaders());

export const addCalendarUser    = (calendarId, userId) => axios.post(`${BASE}/working-time-calendars/${calendarId}/users/${userId}`, {}, authHeaders());
export const removeCalendarUser = (calendarId, userId) => axios.delete(`${BASE}/working-time-calendars/${calendarId}/users/${userId}`, authHeaders());