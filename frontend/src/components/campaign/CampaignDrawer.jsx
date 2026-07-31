import React, { useEffect, useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import {
  createCampaign,
  updateCampaign,
} from "../../api/campaigns";
import { getUsers } from "../../api/users";
import { getTeams } from "../../api/teams";
import { getLeads } from "../../api/leads";
import { getOpportunities } from "../../api/opportunities";

const CampaignDrawer = ({ mode, campaign, onClose, refresh }) => {
  const isView = mode === "view";

  const [form, setForm] = useState({
    name: "",
    status: "",
    type: "",
    start_date: "",
    end_date: "",
    budget: "",
    description: "",
    assigned_user_id: "",
    team_id: "",
    lead_ids: [],
    opportunity_ids: [],
  });

  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [leads, setLeads] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [openLeads, setOpenLeads] = useState(false);
  const [openOpps, setOpenOpps] = useState(false);

  useEffect(() => {
    getUsers().then((res) => setUsers(res.data || res || [])).catch(() => {});
    getTeams().then((res) => setTeams(res.data || res || [])).catch(() => {});
    getLeads().then((res) => setLeads(res.data || res || [])).catch(() => {});
    getOpportunities().then((res) => setOpportunities(res.data || res || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (campaign && (mode === "edit" || mode === "view")) {
      setForm({
        name: campaign.name || "",
        status: campaign.status || "",
        type: campaign.type || "",
        start_date: campaign.start_date || "",
        end_date: campaign.end_date || "",
        budget: campaign.budget !== null && campaign.budget !== undefined ? campaign.budget : "",
        description: campaign.description || "",
        assigned_user_id: campaign.assigned_user_id ? String(campaign.assigned_user_id) : "",
        team_id: campaign.team_id !== null && campaign.team_id !== undefined ? String(campaign.team_id) : "",
        lead_ids: campaign.leads ? campaign.leads.map(l => String(l.id)) : [],
        opportunity_ids: campaign.opportunities ? campaign.opportunities.map(o => String(o.id)) : [],
      });
    } else {
      setForm({
        name: "",
        status: "",
        type: "",
        start_date: "",
        end_date: "",
        budget: "",
        description: "",
        assigned_user_id: "",
        team_id: "",
        lead_ids: [],
        opportunity_ids: [],
      });
    }
  }, [campaign, mode]);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleMultiSelect = (id, field) => {
    if (isView) return;
    const strId = String(id);
    setForm((prev) => {
      const exists = prev[field].includes(strId);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((item) => item !== strId)
          : [...prev[field], strId],
      };
    });
  };

  const handleSubmit = async () => {
    if (saving) return;
    setSaving(true);
    setError("");

    const payload = {
      ...form,
      budget: form.budget === "" ? null : Number(form.budget),
      assigned_user_id: form.assigned_user_id === "" ? null : form.assigned_user_id,
      team_id: form.team_id === "" || form.team_id === "None" ? null : String(form.team_id),
      lead_ids: form.lead_ids.map(id => Number(id)),
      opportunity_ids: form.opportunity_ids.map(id => Number(id)),
    };

    try {
      if (mode === "edit") {
        await updateCampaign(campaign.id, payload);
      } else {
        await createCampaign(payload);
      }
      refresh();
      onClose();
    } catch (err) {
      console.error("Failed to save campaign", err);
      setError(
        err.response?.data?.error ||
        (err.message === "Network Error"
          ? "Could not reach the server. Check that the backend is running and try again."
          : "Failed to save campaign")
      );
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === "create"
      ? "New Campaign"
      : mode === "edit"
      ? "Edit Campaign"
      : "View Campaign";

  return (
    <div className="drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Campaign</span>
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
          <label>Campaign Name</label>
          <input
            name="name"
            value={form.name || ""}
            placeholder="e.g. Summer Sale 2026"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="grid">
          <div className="field">
            <label>Status</label>
            <select
              name="status"
              value={form.status || ""}
              onChange={handleChange}
              disabled={isView}
            >
              <option value="">Select status</option>
              <option value="Planned">Planned</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="field">
            <label>Type</label>
            <select
              name="type"
              value={form.type || ""}
              onChange={handleChange}
              disabled={isView}
            >
              <option value="">Select type</option>
              <option value="Email">Email</option>
              <option value="Social">Social</option>
              <option value="Ads">Ads</option>
            </select>
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label>Start Date</label>
            <input
              type="date"
              name="start_date"
              value={form.start_date || ""}
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>End Date</label>
            <input
              type="date"
              name="end_date"
              value={form.end_date || ""}
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label>Assigned User</label>
            <select
              name="assigned_user_id"
              value={form.assigned_user_id || ""}
              onChange={handleChange}
              disabled={isView}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.fullname || u.username || u.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Team</label>
            <select
              name="team_id"
              value={form.team_id !== null && form.team_id !== undefined ? String(form.team_id) : ""}
              onChange={handleChange}
              disabled={isView}
            >
              <option value="">None</option>
              {teams.map((t) => (
                <option key={t.id} value={String(t.id)}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid">
          <div className="field" style={{ position: "relative" }}>
            <label>Link Leads (Multiple)</label>
            <div
              onClick={() => !isView && setOpenLeads(!openLeads)}
              style={{
                padding: "10px 12px",
                border: "1px solid #f1d0cb",
                borderRadius: "10px",
                background: "#ffffff",
                cursor: "pointer",
                fontSize: "13.5px",
                color: "#0f172a",
                minHeight: "40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}
            >
              <span>
                {form.lead_ids.length > 0
                  ? `${form.lead_ids.length} lead(s) selected`
                  : "Select leads..."}
              </span>
              <span style={{ fontSize: "10px", color: "#b86b63" }}>▼</span>
            </div>

            {openLeads && !isView && (
              <div style={{
                position: "absolute",
                top: "100%",
                left: 0,
                right: 0,
                background: "#ffffff",
                border: "1px solid #f1d0cb",
                borderRadius: "10px",
                boxShadow: "0 8px 24px rgba(192, 57, 43, 0.1)",
                zIndex: 100,
                maxHeight: "160px",
                overflowY: "auto",
                marginTop: "4px"
              }}>
                {leads.map((l) => {
                  const isSelected = form.lead_ids.includes(String(l.id));
                  return (
                    <div
                      key={l.id}
                      onClick={() => toggleMultiSelect(l.id, "lead_ids")}
                      style={{
                        padding: "8px 12px",
                        fontSize: "13px",
                        cursor: "pointer",
                        background: isSelected ? "#fdecea" : "transparent",
                        color: isSelected ? "#c0392b" : "#0f172a",
                        fontWeight: isSelected ? "600" : "400",
                        borderBottom: "1px solid #f4f0ef"
                      }}
                    >
                      {isSelected ? "✓ " : ""}{l.full_name || l.name || `Lead #${l.id}`}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="field" style={{ position: "relative" }}>
            <label>Link Opportunities (Multiple)</label>
            <div
              onClick={() => !isView && setOpenOpps(!openOpps)}
              style={{
                padding: "10px 12px",
                border: "1px solid #f1d0cb",
                borderRadius: "10px",
                background: "#ffffff",
                cursor: "pointer",
                fontSize: "13.5px",
                color: "#0f172a",
                minHeight: "40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}
            >
              <span>
                {form.opportunity_ids.length > 0
                  ? `${form.opportunity_ids.length} opportunity(ies) selected`
                  : "Select opportunities..."}
              </span>
              <span style={{ fontSize: "10px", color: "#b86b63" }}>▼</span>
            </div>

            {openOpps && !isView && (
              <div style={{
                position: "absolute",
                top: "100%",
                left: 0,
                right: 0,
                background: "#ffffff",
                border: "1px solid #f1d0cb",
                borderRadius: "10px",
                boxShadow: "0 8px 24px rgba(192, 57, 43, 0.1)",
                zIndex: 100,
                maxHeight: "160px",
                overflowY: "auto",
                marginTop: "4px"
              }}>
                {opportunities.map((o) => {
                  const isSelected = form.opportunity_ids.includes(String(o.id));
                  return (
                    <div
                      key={o.id}
                      onClick={() => toggleMultiSelect(o.id, "opportunity_ids")}
                      style={{
                        padding: "8px 12px",
                        fontSize: "13px",
                        cursor: "pointer",
                        background: isSelected ? "#fdecea" : "transparent",
                        color: isSelected ? "#c0392b" : "#0f172a",
                        fontWeight: isSelected ? "600" : "400",
                        borderBottom: "1px solid #f4f0ef"
                      }}
                    >
                      {isSelected ? "✓ " : ""}{o.name || `Opportunity #${o.id}`}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="field">
          <label>Budget</label>
          <input
            type="number"
            name="budget"
            value={form.budget !== null && form.budget !== undefined ? form.budget : ""}
            placeholder="e.g. 5000"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="field">
          <label>Description</label>
          <ReactQuill
            value={form.description || ""}
            onChange={(val) =>
              !isView && setForm({ ...form, description: val })
            }
            readOnly={isView}
          />
        </div>
        {error && <div className="doc-error" style={{ color: "#c0392b", fontSize: "12.5px", fontWeight: "600" }}>{error}</div>}
      </div>

      <div className="drawer-footer">
        <button className="btn-outline" onClick={onClose}>Cancel</button>

        {mode !== "view" && (
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : "Save Campaign"}
          </button>
        )}
      </div>
    </div>
  );
};

export default CampaignDrawer;