import React, { useEffect, useState } from "react";
import { createReport, updateReport, getReportsMeta } from "../../api/reports";
import {
  ENTITY_TYPES,
  ENTITY_FIELDS_FALLBACK,
  DATE_RANGE_OPTIONS,
  REPORT_TYPE_OPTIONS,
  CHART_TYPE_OPTIONS,
  fieldLabel,
} from "./reportUtils";

const emptyForm = {
  name: "",
  description: "",
  entity_type: "Lead",
  report_type: "Grid",
  group_by: "",
  date_field: "",
  date_range: "current_year",
  chart_type: "column",
};

const ReportDrawer = ({ mode, report, onClose, refresh }) => {
  const isView = mode === "view";
  const [meta, setMeta] = useState(ENTITY_FIELDS_FALLBACK);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [loadingMeta, setLoadingMeta] = useState(true);

  useEffect(() => {
    setLoadingMeta(true);
    getReportsMeta()
      .then((res) => setMeta({ ...ENTITY_FIELDS_FALLBACK, ...(res.data || {}) }))
      .catch(() => setMeta(ENTITY_FIELDS_FALLBACK))
      .finally(() => setLoadingMeta(false));
  }, []);

  useEffect(() => {
    if (report) setForm({ ...emptyForm, ...report });
  }, [report]);

  const entityMeta =
    meta[form.entity_type] || ENTITY_FIELDS_FALLBACK[form.entity_type] || { group_by_options: [], date_fields: [] };

  const handleChange = (e) => {
    if (isView) return;
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // reset dependent fields when the entity changes
      if (name === "entity_type") {
        next.group_by = "";
        next.date_field = "";
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      alert("Report name is required");
      return;
    }

    try {
      setSaving(true);
      if (mode === "edit") {
        await updateReport(report.id, form);
      } else {
        await createReport(form);
      }
      refresh();
      onClose();
    } catch (err) {
      console.error("Report save failed:", err);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        (err.request && !err.response
          ? "Could not reach the server. Check your connection or that the backend is running."
          : null) ||
        err.message ||
        "Failed to save report";
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const title = mode === "create" ? "New Report" : mode === "edit" ? "Edit Report" : "View Report";

  return (
    <div className="drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Report</span>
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
          <label>Report Name</label>
          <input
            name="name"
            value={form.name}
            placeholder="e.g. Calls by Month"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="grid">
          <div className="field">
            <label>Entity Type</label>
            <select name="entity_type" value={form.entity_type} onChange={handleChange} disabled={isView}>
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Report Type</label>
            <select name="report_type" value={form.report_type} onChange={handleChange} disabled={isView}>
              {REPORT_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        {form.report_type === "Grid" && (
          <div className="field">
            <label>Group By</label>
            <select name="group_by" value={form.group_by} onChange={handleChange} disabled={isView}>
              <option value="">Select field</option>
              {entityMeta.group_by_options.map((f) => (
                <option key={f} value={f}>{fieldLabel(f)}</option>
              ))}
            </select>
            {loadingMeta && <span className="field-hint">Loading field options…</span>}
          </div>
        )}

        <div className="grid">
          <div className="field">
            <label>Date Field</label>
            <select name="date_field" value={form.date_field} onChange={handleChange} disabled={isView}>
              <option value="">Select field</option>
              {entityMeta.date_fields.map((f) => (
                <option key={f} value={f}>{fieldLabel(f)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Date Range</label>
            <select name="date_range" value={form.date_range} onChange={handleChange} disabled={isView}>
              {DATE_RANGE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label>Chart Type</label>
          <select name="chart_type" value={form.chart_type} onChange={handleChange} disabled={isView}>
            {CHART_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Description</label>
          <textarea
            name="description"
            rows={4}
            value={form.description || ""}
            placeholder="What does this report answer?"
            onChange={handleChange}
            disabled={isView}
          />
        </div>
      </div>

      <div className="drawer-footer">
        <button className="btn-outline" onClick={onClose} disabled={saving}>Cancel</button>

        {mode !== "view" && (
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving && <span className="btn-spinner" />}
            {saving ? "Saving..." : "Save Report"}
          </button>
        )}
      </div>
    </div>
  );
};

export default ReportDrawer;