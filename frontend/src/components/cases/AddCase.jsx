import React, { useEffect, useState } from 'react';
import axios from 'axios';

const TYPES = ["Question", "Incident", "Problem"];
const STATUSES = ["New", "Assigned", "Pending", "Rejected", "Duplicated", "Closed"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const AddCaseModal = ({ form, onRefresh, isOpen, saving, onChange, onSave, onClose, title = "New Case" }) => {
  const [accounts, setAccounts] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // Tracks which custom dropdown is open
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (isOpen) {
      const fetchAccounts = async () => {
        try {
          const res = await axios.get('http://localhost:5000/api/accounts', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setAccounts(res.data);
        } catch (err) {
          console.error("Error fetching accounts:", err);
        }
      };
      fetchAccounts();
      setOpenDropdown(null); // Reset dropdowns on open
    }
  }, [isOpen, token]);

  useEffect(() => {
    if (form.account_id) {
      const fetchUsersForAccount = async () => {
        try {
          const res = await axios.get(`http://localhost:5000/api/users?account_id=${form.account_id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setFilteredUsers(res.data);
        } catch (err) {
          console.error("Error fetching users:", err);
        }
      };
      fetchUsersForAccount();
    } else {
      setFilteredUsers([]);
    }
  }, [form.account_id, token]);

  // Contact dropdown was previously hardcoded to an empty array (no fetch
  // at all), which is why it always showed "No options available".
  // Contacts don't have their own account-scoped endpoint, so we fetch
  // everything the logged-in user can see and filter to the chosen account.
  useEffect(() => {
    if (form.account_id) {
      const fetchContactsForAccount = async () => {
        setLoadingContacts(true);
        try {
          const res = await axios.get("http://localhost:5000/api/contacts", {
            headers: { Authorization: `Bearer ${token}` }
          });
          const forAccount = (res.data || []).filter(
            (c) => String(c.account_id) === String(form.account_id)
          );
          setFilteredContacts(forAccount);
        } catch (err) {
          console.error("Error fetching contacts:", err);
          setFilteredContacts([]);
        } finally {
          setLoadingContacts(false);
        }
      };
      fetchContactsForAccount();
    } else {
      setFilteredContacts([]);
    }
  }, [form.account_id, token]);

  // Helper function to render the custom sleek dropdown
  const renderDropdown = (name, placeholder, options, currentValue, disabled = false) => {
    const isOpen = openDropdown === name;
    const selectedOption = options.find(opt => opt.value === currentValue);
    const displayLabel = selectedOption ? selectedOption.label : placeholder;

    return (
      <div style={{ position: "relative", width: "100%" }}>
        {/* Dropdown Trigger */}
        <div
          onClick={(e) => {
            if (disabled) return;
            e.stopPropagation();
            setOpenDropdown(isOpen ? null : name);
          }}
          className="styled-input"
          style={{
            padding: "10px 14px", border: "1px solid #ddd", borderRadius: "4px",
            cursor: disabled ? "not-allowed" : "pointer",
            display: "flex", justifyContent: "space-between", alignItems: "center",
            background: disabled ? "#f9f9f9" : "#fff",
            color: currentValue ? "#333" : "#999",
            userSelect: "none"
          }}
        >
          <span>{displayLabel}</span>
          <span style={{ fontSize: "10px", color: "#666" }}>▼</span>
        </div>

        {/* Dropdown Menu (Using your exact priority styles) */}
        {isOpen && (
          <div
            style={{
              position: "absolute", top: "100%", left: "0", marginTop: "8px",
              background: "#fff", border: "1px solid #eee", borderRadius: "6px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)", zIndex: 100, width: "100%",
              maxHeight: "200px", overflowY: "auto"
            }}
          >
            {options.map(opt => {
              const isSelected = opt.value === currentValue;
              return (
                <div
                  key={opt.value}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange({ target: { name, value: opt.value } });
                    setOpenDropdown(null); // Close after selection
                  }}
                  style={{
                    padding: "10px 16px", fontSize: "13px", cursor: "pointer",
                    fontWeight: isSelected ? "600" : "500",
                    color: isSelected ? "#8b2e21" : "#333",
                    background: isSelected ? "#f5eaea" : "transparent",
                    transition: "background 0.2s"
                  }}
                  onMouseEnter={(e) => e.target.style.background = isSelected ? "#f5eaea" : "#f9f9f9"}
                  onMouseLeave={(e) => e.target.style.background = isSelected ? "#f5eaea" : "transparent"}
                >
                  {opt.label}
                </div>
              );
            })}
            {options.length === 0 && (
              <div style={{ padding: "10px 16px", fontSize: "13px", color: "#999" }}>
                No options available
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Clicking the panel closes any open dropdown */}
      <div className="modal-panel" onClick={(e) => { e.stopPropagation(); setOpenDropdown(null); }} style={{ maxWidth: '800px' }}>
        
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
        </div>

        <div className="modal-body">
          <div className="form-grid-2-col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            
            {/* Left Column */}
            <div className="form-column">
              <div className="form-field">
                <input 
                  name="title" 
                  value={form.title || ''} 
                  onChange={onChange} 
                  placeholder="Name" 
                  className="styled-input" 
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', boxSizing: 'border-box' }}
                />
              </div>

              <div className="form-field" style={{ marginTop: '15px' }}>
                {renderDropdown(
                  "type", 
                  "Type", 
                  TYPES.map(t => ({ label: t, value: t })), 
                  form.type
                )}
              </div>

              <div className="form-field" style={{ marginTop: '15px' }}>
                {renderDropdown(
                  "status", 
                  "Status", 
                  STATUSES.map(s => ({ label: s, value: s })), 
                  form.status
                )}
              </div>

              <div className="form-field" style={{ marginTop: '15px' }}>
                {renderDropdown(
                  "priority", 
                  "Priority", 
                  PRIORITIES.map(p => ({ label: p, value: p })), 
                  form.priority
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="form-column">
              
              {/* ACCOUNT SELECTION WITH CLEAR BUTTON */}
              <div className="form-field" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                {renderDropdown(
                  "account_id", 
                  "Select Account...", 
                  accounts.map(acc => ({ label: acc.name, value: acc.id })), 
                  form.account_id
                )}
                {form.account_id && (
                  <span 
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange({ target: { name: 'account_id', value: '' } });
                    }}
                    style={{
                      position: "absolute", right: "30px", top: "50%", transform: "translateY(-50%)",
                      fontSize: "12px", fontWeight: "600", color: "#8b2e21",
                      background: "#f5eaea", borderRadius: "50%", width: "18px", height: "18px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", zIndex: 10
                    }}
                  >✕</span>
                )}
              </div>

              {/* USER SELECTION SECOND */}
              <div className="form-field" style={{ marginTop: '15px' }}>
                {renderDropdown(
                  "assigned_user_id", 
                  "Select Assigned User...", 
                  filteredUsers.map(user => ({ label: user.fullname || user.name, value: user.id })), 
                  form.assigned_user_id,
                  !form.account_id // Disabled condition
                )}
              </div>

              <div className="form-field" style={{ marginTop: '15px' }}>
                {renderDropdown(
                  "contact",
                  form.account_id ? "Select Contact..." : "Select an account first",
                  filteredContacts.map(c => ({ label: c.full_name, value: c.full_name })),
                  form.contact,
                  !form.account_id // Disabled until an account is chosen, same as Assigned User
                )}
                {loadingContacts && (
                  <div style={{ fontSize: "12px", color: "#999", marginTop: "4px" }}>
                    Loading contacts…
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="rich-text-editor" style={{ marginTop: '25px', border: '1px solid #ddd', borderRadius: '4px' }}>
            <div className="editor-toolbar" style={{ padding: '8px', borderBottom: '1px solid #ddd', display: 'flex', gap: '15px', alignItems: 'center', color: '#666' }}>
               <span style={{ fontSize: '13px' }}>Sans Serif ▾</span>
               <strong>B</strong> <em>I</em> <u>U</u>
            </div>
            <textarea 
              name="description" 
              value={form.description || ''} 
              onChange={onChange} 
              style={{ width: '100%', border: 'none', minHeight: '150px', padding: '15px', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
              placeholder="Case Description..."
            />
          </div>
        </div>

        <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', padding: '20px' }}>
          <button className="modal-cancel-btn" onClick={onClose} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
          <button 
            className="modal-save-btn" 
            onClick={onSave} 
            disabled={saving}
            style={{ background: '#8b2e21', color: '#fff', padding: '8px 16px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>

      </div>
    </div>
  );
};

export default AddCaseModal;