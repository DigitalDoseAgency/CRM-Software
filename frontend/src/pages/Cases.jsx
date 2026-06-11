// src/pages/Cases.jsx

import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import "../styles/cases.css";
import { getCases, createCase } from "../api/cases";
import CasesToolbar from "../components/cases/CaseToolbar";
import CasesTable   from "../components/cases/CaseTable";
import AddCaseModal from "../components/cases/AddCase";
import axios from "axios";

const EMPTY_FORM = {
  title: "", 
  type: "Question", 
  status: "New", 
  priority: "Normal",
  contact: "", 
  assigned_user_id: "", 
  account_id: "",
  description: "",
};

const Cases = () => {
  const location = useLocation();
  const [cases, setCases]           = useState([]);
  const [search, setSearch]         = useState("");
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving]         = useState(false);
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [selectedCases, setSelectedCases]   = useState(new Set());

  useEffect(() => { 
    fetchCases(); 
    
    // Check for modal trigger from URL
    const params = new URLSearchParams(location.search);
    if (params.get("showModal") === "true") {
      setShowModal(true);
    }
  }, [location.search]);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const res = await getCases();
      setCases(res.data);
    } catch (err) {
      console.error("Failed to fetch cases", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedCases.size === 0) return;
    
    if (!window.confirm(`Are you sure you want to delete ${selectedCases.size} case(s)?`)) return;

    try {
      const token = localStorage.getItem("token");
      for (let id of selectedCases) {
        await axios.delete(`http://localhost:5000/api/cases/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      fetchCases(); 
      setSelectedCases(new Set()); 
    } catch (error) {
      console.error("Error deleting cases:", error);
      alert("Failed to delete. Check the console.");
    }
  };

  const filtered = cases.filter((c) => {
    const matchesSearch = [c.title, c.number, c.status, c.priority, c.account_name]
      .join(" ").toLowerCase().includes(search.toLowerCase());
    const matchesPriority = priorityFilter === "All" || c.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = async () => {
    const errs = {};
    if (!form.title.trim()) errs.title = "Case title is required";
    if (!form.type)        errs.type = "Please select a type";
    if (Object.keys(errs).length > 0) { setFormErrors(errs); return; }

    try {
      setSaving(true);
      const res = await createCase(form);
      setCases((prev) => [res.data, ...prev]);
      setShowModal(false);
      setForm(EMPTY_FORM);
      setFormErrors({});
    } catch (err) {
      alert(err.response?.data?.error || "Failed to save case");
    } finally {
      setSaving(false);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setForm(EMPTY_FORM);
    setFormErrors({});
  };

  return (
    <div className="cases-page">
      <div className="cases-scroll">

        <div className="cases-header">
          <div className="cases-title-row">
            <div className="cases-title-accent" />
            <h2 className="cases-title">Cases</h2>
            <span className="cases-count">{filtered.length}</span>
          </div>
        </div>

        <CasesToolbar
          search={search}
          onSearch={setSearch}
          onAdd={() => setShowModal(true)}
          onDelete={handleDeleteSelected} 
          selectedCount={selectedCases.size}
        />

        <div className="table-wrapper">
          <CasesTable
            cases={filtered}
            loading={loading}
            search={search}
            priorityFilter={priorityFilter} 
            setPriorityFilter={setPriorityFilter}
            onRefresh={fetchCases}
            onClearSearch={() => setSearch("")}
            selected={selectedCases} 
            setSelected={setSelectedCases}
          />
        </div>

      </div>

      {showModal && (
        <AddCaseModal
          isOpen={showModal}
          form={form}
          formErrors={formErrors}
          saving={saving}
          onChange={handleFormChange}
          onSave={handleSave}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};

export default Cases;