import React, { useState, useEffect, useCallback } from 'react';
import { getEmployees } from '../api/employees'; 

import EmpToolbar from '../components/employees/EmpToolbar';
import EmpTable from '../components/employees/EmpTable';
import EmpDetails from '../components/employees/EmpDetails';
import AddEmployeeModal from '../components/employees/AddEmployeeModal';

import '../styles/employees.css'; 

const PageLoader = ({ name }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '50px' }}>
    <div style={{ 
      width: '40px', height: '40px', border: '4px solid #f3f3f3', 
      borderTop: '4px solid #c0392b', borderRadius: '50%', 
      animation: 'spin 1s linear infinite' 
    }}></div>
    <p style={{ marginTop: '12px', fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>Loading {name}...</p>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

const EmployeesPage = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  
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

  const uniqueEmployees = Array.from(
    new Map(
      employees
        .filter(e => e.name || e.fullname) 
        .map(emp => [emp.name || emp.fullname, emp])
    ).values()
  ).sort((a, b) => (a.name || a.fullname).localeCompare(b.name || b.fullname));

  const filteredEmployees = employees.filter(emp => {
    const nameToMatch = emp.name || emp.fullname || '';
    const safeSearchTerm = searchTerm || '';
    const matchesSearch = nameToMatch.toLowerCase().includes(safeSearchTerm.toLowerCase());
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
            <PageLoader name="Employees" />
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