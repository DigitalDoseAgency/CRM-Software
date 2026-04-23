import React, { useState, useEffect } from 'react';
import { Search, Plus, FileUp, MoreVertical } from 'lucide-react';
import { getEmployeeTasks } from '../../api/employees'; 
import '../../styles/employee-tabs.css';
const TasksTab = ({ employee }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('hide-completed');
  
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // ─── FETCH REAL TASKS FROM POSTGRES ───
  useEffect(() => {
    const fetchTasks = async () => {
      if (!employee?.id) return;
      try {
        setLoading(true);
        const res = await getEmployeeTasks(employee.id);
        setTasks(res.data || []);
      } catch (error) {
        console.error("Failed to fetch tasks:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchTasks();
  }, [employee?.id]);

  // ─── HELPER FOR PRIORITY COLORS ───
  const getPriorityClass = (priority) => {
    if (priority === 'High') return 'priority-high';
    if (priority === 'Medium') return 'priority-medium';
    return 'priority-low';
  };

  // ─── FILTER LOGIC (Optional client-side filtering) ───
  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          task.parent_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filter === 'hide-completed' ? task.status !== 'Completed' : true;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="tasks-tab-wrap">
      {/* ─── TOOLBAR ─── */}
      <div className="tasks-toolbar">
        <div className="tasks-tb-left">
          <select 
            className="tasks-select" 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="hide-completed">Hide completed task</option>
            <option value="all">Show all tasks</option>
          </select>

          <div className="tasks-search-wrap">
            <Search size={14} className="search-icon" />
            <input 
              type="text" 
              placeholder="Start typing to search" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>


      {/* ─── TABLE ─── */}
      <div className="tasks-table-card mt-16">
        <div className="table-responsive">
          <table className="tasks-table">
            <thead>
              <tr>
                <th><input type="checkbox" /></th>
                <th>Code</th>
                <th>Task</th>
                <th>Completed On</th>
                <th>Start Date</th>
                <th>Due Date ⇅</th>
                <th>Estimated Time ⇅</th>
                <th>Hours Logged ⇅</th>
                <th>Status ⇅</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="11" style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                    Loading tasks...
                  </td>
                </tr>
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="11" style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                    No tasks found.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => (
                  <tr key={task.id}>
                    <td><input type="checkbox" /></td>
                    
                    {/* Fake task code based on ID for visual consistency */}
                    <td className="task-code">TSK-{task.id}</td>
                    
                    {/* Complex Task Cell: Title + Priority Pill + Project Name */}
                    <td>
                      <div className="task-title-cell">
                        <span className="task-title">{task.title}</span>
                        <span className={`task-priority ${getPriorityClass(task.priority)}`}>
                          {task.priority || 'Normal'}
                        </span>
                        <span className="task-project">{task.parent_name || 'General Project'}</span>
                      </div>
                    </td>

                    <td>--</td> {/* Placeholder for Completed On */}
                    
                    <td>{task.date_start || '--'}</td>
                    
                    {/* Truncate ISO strings to just the Date part (YYYY-MM-DD) if necessary */}
                    <td className="task-due-date">
                      {task.due_date ? task.due_date.split('T')[0] : '--'}
                    </td>
                    
                    <td>{task.duration || '0s'}</td>
                    <td>0s</td> {/* Placeholder for actual hours logged */}
                    
                    
                    {/* Status Mock */}
                    <td>
                      <div className="status-dropdown-mock">
                        <span className={`status-dot ${task.status ? task.status.toLowerCase() : 'planned'}`}></span>
                        {task.status || 'Planned'} ▾
                      </div>
                    </td>
                    
                    {/* Action Dots */}
                    <td>
                      <button className="action-dots-btn">
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TasksTab;