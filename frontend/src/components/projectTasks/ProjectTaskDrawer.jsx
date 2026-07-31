import React, { useEffect, useState } from "react";
import { createProjectTask, updateProjectTask, getProjectTasks } from "../../api/projectTasks";
import { getProjects } from "../../api/projects";
import { getTeams } from "../../api/teams";

const EMPTY_FORM = {
  project_id: "",
  name: "",
  stage: "To Do",
  group_name: "",
  priority: "Normal",
  team_id: "",
  date_start: "",
  date_end: "",
  dependent_on_id: "",
  hours: "",
  assignee: "",
  owner: "",
  collaborators: "",
  description: "",
};

const ProjectTaskDrawer = ({ mode, task, onClose, refresh, canManage = true }) => {
  // If someone without manage permission somehow reaches this drawer
  // (e.g. direct state manipulation), fall back to read-only rendering.
  const isView = mode === "view" || !canManage;

  const [form, setForm] = useState(EMPTY_FORM);
  const [projects, setProjects] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [teams, setTeams] = useState([]);

  useEffect(() => {
    getProjects().then((res) => setProjects(res.data)).catch(() => setProjects([]));
    getProjectTasks().then((res) => setAllTasks(res.data)).catch(() => setAllTasks([]));
    getTeams().then((res) => setTeams(res.data)).catch(() => setTeams([]));
  }, []);

  useEffect(() => {
    if (task) {
      setForm({
        ...EMPTY_FORM,
        ...task,
        project_id: task.project_id || "",
        team_id: task.team_id || "",
        dependent_on_id: task.dependent_on_id || "",
        hours: task.hours ?? "",
        collaborators: Array.isArray(task.collaborators) ? task.collaborators.join(", ") : (task.collaborators || ""),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [task]);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    const payload = {
      ...form,
      project_id: form.project_id ? Number(form.project_id) : null,
      team_id: form.team_id || null,
      dependent_on_id: form.dependent_on_id ? Number(form.dependent_on_id) : null,
      hours: form.hours === "" ? null : Number(form.hours),
      collaborators: form.collaborators
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    };

    if (mode === "edit") {
      await updateProjectTask(task.id, payload);
    } else {
      await createProjectTask(payload);
    }
    refresh();
    onClose();
  };

  const title =
    mode === "create"
      ? "New Project Task"
      : mode === "edit"
      ? "Edit Project Task"
      : "View Project Task";

  const dependentOptions = allTasks.filter(
    (t) => String(t.project_id) === String(form.project_id) && t.id !== (task && task.id)
  );

  return (
    <div className="drawer pj-drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Project Task</span>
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
          <label>Task Name</label>
          <input
            name="name"
            value={form.name}
            placeholder="e.g. Refactor ACL framework"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="grid">
          <div className="field">
            <label>Project</label>
            <select name="project_id" value={form.project_id} onChange={handleChange} disabled={isView}>
              <option value="">Select project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Group</label>
            <input
              name="group_name"
              value={form.group_name}
              placeholder="e.g. Sprint 2"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label>Stage</label>
            <select name="stage" value={form.stage} onChange={handleChange} disabled={isView}>
              <option>To Do</option>
              <option>In Progress</option>
              <option>Done</option>
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange} disabled={isView}>
              <option>Low</option>
              <option>Normal</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label>Team</label>
          <select name="team_id" value={form.team_id || ""} onChange={handleChange} disabled={isView}>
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

        <div className="grid">
          <div className="field">
            <label>Dependent On</label>
            <select name="dependent_on_id" value={form.dependent_on_id} onChange={handleChange} disabled={isView}>
              <option value="">None</option>
              {dependentOptions.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Hours</label>
            <input
              type="number"
              min="0"
              step="0.5"
              name="hours"
              value={form.hours}
              placeholder="e.g. 4"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label>Assignee</label>
            <input
              name="assignee"
              value={form.assignee}
              placeholder="e.g. Ben Smith"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>Owner</label>
            <input
              name="owner"
              value={form.owner}
              placeholder="e.g. Jack Adams"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="field">
          <label>Collaborators</label>
          <input
            name="collaborators"
            value={form.collaborators}
            placeholder="e.g. Vikram, Neha (comma separated)"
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
            Save Task
          </button>
        )}
      </div>
    </div>
  );
};

export default ProjectTaskDrawer;