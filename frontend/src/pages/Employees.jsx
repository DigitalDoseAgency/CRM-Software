import React, { useState, useEffect, useCallback } from 'react';
import { getEmployees } from '../api/employees'; 

import EmpToolbar from '../components/employees/EmpToolbar';
import EmpTable from '../components/employees/EmpTable';
import EmpDetails from '../components/employees/EmpDetails';
import AddEmployeeModal from '../components/employees/AddEmployeeModal';

import '../styles/employees.css'; 

const EmployeesPage = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterName, setFilterName] = useState('');

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getEmployees();
      const dataArray = Array.isArray(res.data) ? res.data : (res.data.users || []);
      setEmployees(dataArray);
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // Extract unique employee OBJECTS for the dropdown (deduplicated by name)
  const uniqueEmployees = Array.from(
    new Map(
      employees
        .filter(e => e.name || e.fullname) 
        .map(emp => [emp.name || emp.fullname, emp])
    ).values()
  ).sort((a, b) => (a.name || a.fullname).localeCompare(b.name || b.fullname));

  // Unified Filtering Logic
  const filteredEmployees = employees.filter(emp => {
    const nameToMatch = emp.name || emp.fullname || '';
    const safeSearchTerm = searchTerm || '';
    
    // 1. Check Search Bar
    const matchesSearch = nameToMatch.toLowerCase().includes(safeSearchTerm.toLowerCase());
    
    // 2. Check Dropdown Filter
    const matchesDropdown = filterName === '' ? true : nameToMatch === filterName;
    
    return matchesSearch && matchesDropdown;
  });

  return (
    <div className="emp-page">
      {selectedEmp ? (
        <EmpDetails employee={selectedEmp} onBack={() => setSelectedEmp(null)} />
      ) : (
        <>
          <EmpToolbar 
            onAddClick={() => setShowAddModal(true)} 
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            filterName={filterName}            
            setFilterName={setFilterName}      
            uniqueEmployees={uniqueEmployees}          
          />
          
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 500 }}>
              Loading employees...
            </div>
          ) : (
            <EmpTable 
              data={filteredEmployees} 
              onRowClick={(emp) => setSelectedEmp(emp)} 
            />
          )}
        </>
      )}

      {showAddModal && (
        <AddEmployeeModal 
          onClose={() => setShowAddModal(false)} 
          onEmployeeAdded={fetchEmployees} 
        />
      )}
    </div>
  );
};

export default EmployeesPage;