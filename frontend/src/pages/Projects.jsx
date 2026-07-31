import React, { useEffect, useState } from "react";
import {
  getProjects,
  deleteProject,
} from "../api/projects";
import ProjectDrawer from "../components/projects/ProjectDrawer";
import ProjectView from "../components/projects/ProjectView";
import { STATUS_CLASS, formatDate, getInitials, groupByBoard } from "../components/projects/projectUtils";
import usePermissions from "../hooks/usePermissions";
import "../styles/projects.css";

const Projects = () => {
  const { canManage } = usePermissions();
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewProject, setViewProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [collapsedBoards, setCollapsedBoards] = useState({});
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create",
    project: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getProjects();
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((p) =>
    (p.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const grouped = groupByBoard(filteredData);
  const boardNames = Object.keys(grouped);

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleBoard = (board) => {
    setCollapsedBoards((prev) => ({ ...prev, [board]: !prev[board] }));
  };

  const handleDelete = async () => {
    if (selected.length === 0) return;
    for (let id of selected) {
      await deleteProject(id);
    }
    setSelected([]);
    loadData();
  };

  const closeDrawer = () => {
    setDrawer({ ...drawer, open: false });
  };

  const refreshViewProject = async () => {
    const res = await getProjects();
    setData(res.data);
    if (viewProject) {
      const updated = res.data.find((p) => p.id === viewProject.id);
      if (updated) setViewProject(updated);
    }
  };

  return (
    <div className="crm-container pj-container">
      {viewProject ? (
        <ProjectView
          project={viewProject}
          onBack={() => setViewProject(null)}
          onEdit={() =>
            setDrawer({ open: true, mode: "edit", project: viewProject })
          }
          canManage={canManage}
        />
      ) : (
        <>
          <div className="crm-header">
            <div>
              <h2>Projects</h2>
              <p className="crm-subtitle">Track project boards, timelines, and members in one place.</p>
            </div>

            <div className="crm-actions">
              <div className="crm-search-wrap">
                <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  placeholder="Search projects"
                  className="crm-search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {canManage && (
                <button
                  className="btn-outline"
                  onClick={handleDelete}
                  disabled={selected.length === 0}
                >
                  Delete{selected.length > 0 ? ` (${selected.length})` : ""}
                </button>
              )}

              {canManage && (
                <button
                  className="btn-primary"
                  onClick={() =>
                    setDrawer({ open: true, mode: "create", project: null })
                  }
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Create Project
                </button>
              )}
            </div>
          </div>

          <div className="crm-table-card">
            {loading ? (
              <div className="table-loading">
                <div className="loading-spinner" />
                Loading projects...
              </div>
            ) : boardNames.length === 0 ? (
              <div className="crm-empty">
                <p>No projects found.</p>
              </div>
            ) : (
              boardNames.map((board) => (
                <div key={board} className="pj-board-group">
                  <button className="pj-board-head" onClick={() => toggleBoard(board)}>
                    <svg
                      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      className={`pj-board-chevron ${collapsedBoards[board] ? "is-collapsed" : ""}`}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                    </svg>
                    <span>{board}</span>
                    <span className="pj-board-count">{grouped[board].length}</span>
                  </button>

                  {!collapsedBoards[board] && (
                    <div className="crm-table pj-table">
                      <div className="crm-row pj-row header">
                        <div></div>
                        <div>Name</div>
                        <div>Account</div>
                        <div>Members</div>
                        <div>Status</div>
                        <div>Period</div>
                      </div>

                      {grouped[board].map((p) => (
                        <div
                          key={p.id}
                          className={`crm-row pj-row ${selected.includes(p.id) ? "is-selected" : ""}`}
                          onClick={() => setViewProject(p)}
                        >
                          <div onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selected.includes(p.id)}
                              onChange={() => toggleSelect(p.id)}
                            />
                          </div>

                          <div className="link">{p.name}</div>

                          <div className="cv-muted">{p.account || "--"}</div>

                          <div className="pj-members-cell">
                            {(p.members || []).slice(0, 3).map((m, i) => (
                              <span key={i} className="pj-member-avatar pj-member-avatar-sm" title={m}>
                                {getInitials(m)}
                              </span>
                            ))}
                            {(p.members || []).length > 3 && (
                              <span className="pj-member-avatar pj-member-avatar-sm pj-member-more">
                                +{p.members.length - 3}
                              </span>
                            )}
                            {(p.members || []).length === 0 && <span className="cv-muted">--</span>}
                          </div>

                          <div>
                            <span className={`pj-badge ${STATUS_CLASS[p.status] || ""}`}>
                              {p.status || "--"}
                            </span>
                          </div>

                          <div className="crm-date">
                            {formatDate(p.date_start)} – {formatDate(p.date_end)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}

      {drawer.open && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <ProjectDrawer
            {...drawer}
            onClose={closeDrawer}
            refresh={refreshViewProject}
            canManage={canManage}
          />
        </>
      )}
    </div>
  );
};

export default Projects;