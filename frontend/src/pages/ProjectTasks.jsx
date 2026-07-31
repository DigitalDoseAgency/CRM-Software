import React, { useEffect, useState } from "react";
import { getProjectTasks, deleteProjectTask } from "../api/projectTasks";
import ProjectTaskDrawer from "../components/projectTasks/ProjectTaskDrawer";
import ProjectTaskView from "../components/projectTasks/ProjectTaskView";
import { STAGE_CLASS, PRIORITY_CLASS, formatDate } from "../components/projectTasks/projectTaskUtils";
import usePermissions from "../hooks/usePermissions";
import "../styles/projects.css";
import "../styles/projectTasks.css";

const STAGE_FILTERS = ["All", "To Do", "In Progress", "Done"];

const ProjectTasks = () => {
  const { canManage } = usePermissions();
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [stageFilter, setStageFilter] = useState("All");
  const [viewTask, setViewTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create",
    task: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getProjectTasks();
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch project tasks", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((t) => {
    const matchesSearch = (t.name || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStage = stageFilter === "All" || t.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async () => {
    if (selected.length === 0) return;
    for (let id of selected) {
      await deleteProjectTask(id);
    }
    setSelected([]);
    loadData();
  };

  const closeDrawer = () => {
    setDrawer({ ...drawer, open: false });
  };

  const refreshViewTask = async () => {
    const res = await getProjectTasks();
    setData(res.data);
    if (viewTask) {
      const updated = res.data.find((t) => t.id === viewTask.id);
      if (updated) setViewTask(updated);
    }
  };

  return (
    <div className="crm-container pj-container">
      {viewTask ? (
        <ProjectTaskView
          task={viewTask}
          onBack={() => setViewTask(null)}
          onEdit={() =>
            setDrawer({ open: true, mode: "edit", task: viewTask })
          }
          refresh={refreshViewTask}
          canManage={canManage}
        />
      ) : (
        <>
          <div className="crm-header">
            <div>
              <h2>Project Tasks</h2>
              <p className="crm-subtitle">Track task stages, timelines, and ownership across every project.</p>
            </div>

            <div className="crm-actions">
              <div className="crm-search-wrap">
                <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  placeholder="Search project tasks"
                  className="crm-search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                className="pt-stage-select"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
              >
                {STAGE_FILTERS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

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
                    setDrawer({ open: true, mode: "create", task: null })
                  }
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Create Task
                </button>
              )}
            </div>
          </div>

          <div className="crm-table-card">
            {loading ? (
              <div className="table-loading">
                <div className="loading-spinner" />
                Loading project tasks...
              </div>
            ) : filteredData.length === 0 ? (
              <div className="crm-empty">
                <p>No project tasks found.</p>
              </div>
            ) : (
              <div className="crm-table pt-table">
                <div className="crm-row pt-row header">
                  <div></div>
                  <div>Name</div>
                  <div>Project</div>
                  <div>Stage</div>
                  <div>Timeline</div>
                  <div>Priority</div>
                </div>

                {filteredData.map((t) => (
                  <div
                    key={t.id}
                    className={`crm-row pt-row ${selected.includes(t.id) ? "is-selected" : ""}`}
                    onClick={() => setViewTask(t)}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.includes(t.id)}
                        onChange={() => toggleSelect(t.id)}
                      />
                    </div>

                    <div className="link">{t.name}</div>

                    <div className="cv-muted">{t.project_name || "--"}</div>

                    <div>
                      <span className={`pt-badge ${STAGE_CLASS[t.stage] || ""}`}>
                        {t.stage || "--"}
                      </span>
                    </div>

                    <div className="crm-date">
                      {formatDate(t.date_start)} – {formatDate(t.date_end)}
                    </div>

                    <div>
                      <span className={`pt-pri ${PRIORITY_CLASS[t.priority] || ""}`}>
                        {t.priority || "--"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {drawer.open && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <ProjectTaskDrawer
            {...drawer}
            onClose={closeDrawer}
            refresh={refreshViewTask}
            canManage={canManage}
          />
        </>
      )}
    </div>
  );
};

export default ProjectTasks;