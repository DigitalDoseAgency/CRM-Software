import api from './axiosConfig';

export const getPayrollData = async (department, employee_id, options) => {
  try {
    const response = await api.get('/api/payroll', {
      params: { 
        department, 
        employee_id,
        ...options 
      }
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching payroll:", error);
    throw error;
  }
};

export const getPayrollById = async (id) => {
  try {
    const response = await api.get(`/api/payroll/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching payroll record ${id}:`, error);
    throw error;
  }
};

export const updatePayroll = async (id, data) => {
  try {
    const response = await api.put(`/api/payroll/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`Error updating payroll record ${id}:`, error);
    throw error;
  }
};

export const deletePayroll = async (id) => {
  try {
    const response = await api.delete(`/api/payroll/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Error deleting payroll record ${id}:`, error);
    throw error;
  }
};