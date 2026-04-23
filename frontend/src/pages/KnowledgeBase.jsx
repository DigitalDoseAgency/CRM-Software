import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getArticles } from "../api/knowledgebase";
import "../styles/KnowledgeBase.css";

const statusOptions = [
  "All",
  "Draft",
  "In Review",
  "Published",
  "Archived",
];

const sortOptions = [
  { value: "latest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name A-Z" },
  { value: "name-desc", label: "Name Z-A" },
];

const normalize = (value) => String(value || "").trim().toLowerCase();

const getDateValue = (item) => {
  return (
    item.publish_date ||
    item.created_at ||
    null
  );
};

const KnowledgeBase = () => {
  const navigate = useNavigate();

  const [articles, setArticles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [accountFilter, setAccountFilter] = useState("All");
  const [sortBy, setSortBy] = useState("latest");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    loadArticles();
  }, []);

  const loadArticles = async () => {
    try {
      const data = await getArticles();
      setArticles(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading articles:", error);
      setArticles([]);
    }
  };

  const uniqueAccounts = useMemo(() => {
    const accounts = articles
      .map((item) => item.account)
      .filter(Boolean);

    return [...new Set(accounts)];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    let list = [...articles];

    const q = searchTerm.trim().toLowerCase();

    if (q) {
      list = list.filter((item) => {
        return [item.name, item.status, item.account]
          .some((field) =>
            String(field || "").toLowerCase().includes(q)
          );
      });
    }

    if (statusFilter !== "All") {
      list = list.filter(
        (item) => normalize(item.status) === normalize(statusFilter)
      );
    }

    if (accountFilter !== "All") {
      list = list.filter(
        (item) => String(item.account || "") === String(accountFilter)
      );
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === "name-asc") {
        return String(a.name || "").localeCompare(String(b.name || ""));
      }

      if (sortBy === "name-desc") {
        return String(b.name || "").localeCompare(String(a.name || ""));
      }

      const dateA = new Date(getDateValue(a)).getTime() || 0;
      const dateB = new Date(getDateValue(b)).getTime() || 0;

      if (sortBy === "oldest") return dateA - dateB;
      return dateB - dateA;
    });

    return list;
  }, [articles, searchTerm, statusFilter, accountFilter, sortBy]);

  const visibleIds = filteredArticles.map((item) => item.id);

  const allVisibleSelected =
    visibleIds.length > 0 &&
    visibleIds.every((id) => selectedIds.includes(id));

  const handleNewArticle = () => {
    navigate("/knowledge-base/new");
  };

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
    }
  };

  const handleToggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
    setAccountFilter("All");
    setSortBy("latest");
    setShowFilters(false);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return isNaN(date.getTime())
      ? "-"
      : date.toLocaleDateString();
  };

  return (
    <div className="kb-container">

      {/* Header */}
      <div className="kb-header">
        <h2>Knowledge Base</h2>
        <button className="kb-new-btn" onClick={handleNewArticle}>
          New Article
        </button>
      </div>

      {/* Toolbar */}
      <div className="kb-toolbar">
        <div className="kb-search-box">
          <input
            type="text"
            placeholder="Search here"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <button
            className="kb-filter-toggle"
            onClick={() => setShowFilters(true)}
          >
            ⋮
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <>
          <div
            className="kb-overlay"
            onClick={() => setShowFilters(false)}
          ></div>

          <div className="kb-side-panel">
            <div className="kb-side-header">
              <h3>Filters</h3>
              <button onClick={() => setShowFilters(false)}>✕</button>
            </div>

            <div className="kb-side-body">
              <div className="kb-filter-row">
                <label>Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {statusOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="kb-filter-row">
                <label>Account</label>
                <select
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                >
                  <option value="All">All</option>
                  {uniqueAccounts.map((acc) => (
                    <option key={acc}>{acc}</option>
                  ))}
                </select>
              </div>

              <div className="kb-filter-row">
                <label>Sort</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="kb-side-footer">
              <button onClick={clearFilters}>Clear</button>
              <button onClick={() => setShowFilters(false)}>Apply</button>
            </div>
          </div>
        </>
      )}

      {/* Table */}
      <div className="kb-table-card">
        <table className="kb-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={handleToggleSelectAll}
                />
              </th>
              <th>Name</th>
              <th>Status</th>
              <th>Account</th>
              <th>Date</th>
            </tr>
          </thead>

          <tbody>
            {filteredArticles.length === 0 ? (
              <tr>
                <td colSpan="5">No articles found</td>
              </tr>
            ) : (
              filteredArticles.map((item) => (
                <tr key={item.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleToggleRow(item.id)}
                    />
                  </td>

                  <td
                    className="kb-link"
                    onClick={() => navigate(`/knowledge-base/${item.id}`)}
                  >
                    {item.name}
                  </td>

                  <td>{item.status}</td>
                  <td>{item.account || "-"}</td>
                  <td>{formatDate(getDateValue(item))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};

export default KnowledgeBase;