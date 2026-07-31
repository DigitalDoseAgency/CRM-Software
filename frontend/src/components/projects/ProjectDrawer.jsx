import React, { useEffect, useState } from "react";
import {
  createProject,
  updateProject,
} from "../../api/projects";
import { getTeams } from "../../api/teams";

const EMPTY_FORM = {
  name: "",
  account: "",
  board: "General",
  status: "Active",
  team_id: "",
  date_start: "",
  date_end: "",
  members: "",
  description: "",
};

const ProjectDrawer = ({ mode, project, onClose, refresh, canManage = true }) => {
  // If someone without manage permission somehow reaches this drawer
  // (e.g. direct state manipulation), fall back to read-only rendering.
  const isView = mode === "view" || !canManage;

  const [form, setForm] = useState(EMPTY_FORM);
  const [teams, setTeams] = useState([]);

  useEffect(() => {
    getTeams().then((res) => setTeams(res.data)).catch(() => setTeams([]));
  }, []);

  useEffect(() => {
    if (project) {
      setForm({
        ...EMPTY_FORM,
        ...project,
        team_id: project.team_id || "",
        members: Array.isArray(project.members) ? project.members.join(", ") : (project.members || ""),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [project]);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    const payload = {
      ...form,
      team_id: form.team_id || null,
      members: form.members
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean),
    };

    if (mode === "edit") {
      await updateProject(project.id, payload);
    } else {
      await createProject(payload);
    }
    refresh();
    onClose();
  };

  const title =
    mode === "create"
      ? "New Project"
      : mode === "edit"
      ? "Edit Project"
      : "View Project";

  return (
    <div className="drawer pj-drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Project</span>
          <h3>{title}</h3>
        </div>

        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className={`drawer-body ${isView ? "is-view" : ""}`}>
        <div className="field">
          <label>Project Name</label>
          <input
            name="name"
            value={form.name}
            placeholder="e.g. Agile Project"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="grid">
          <div className="field">
            <label>Account</label>
            <input
              name="account"
              value={form.account}
              placeholder="e.g. Acme Corp"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>Board</label>
            <input
              name="board"
              value={form.board}
              placeholder="e.g. Marketing"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="field">
          <label>Team</label>
          <select
            name="team_id"
            value={form.team_id || ""}
            onChange={handleChange}
            disabled={isView}
          >
            <option value="">Select team</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        <div className="grid">
          <div className="field">
            <label>Start Date</label>
            <input
              type="date"
              name="date_start"
              value={form.date_start || ""}
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>End Date</label>
            <input
              type="date"
              name="date_end"
              value={form.date_end || ""}
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="field">
          <label>Status</label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            disabled={isView}
          >
            <option>Active</option>
            <option>On Hold</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div className="field">
          <label>Members</label>
          <input
            name="members"
            value={form.members}
            placeholder="e.g. Vikram, Neha, Shubham (comma separated)"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="field">
          <label>Description</label>
          <textarea
            name="description"
            value={form.description || ""}
            onChange={handleChange}
            disabled={isView}
            rows={4}
            className="pj-textarea"
          />
        </div>
      </div>

      <div className="drawer-footer">
        <button className="btn-outline" onClick={onClose}>Cancel</button>

        {mode !== "view" && canManage && (
          <button className="btn-primary" onClick={handleSubmit}>
            Save Project
          </button>
        )}
      </div>
    </div>
  );
};

export default ProjectDrawer;