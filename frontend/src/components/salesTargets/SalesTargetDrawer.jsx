import React, { useEffect, useState } from "react";
import {
  createSalesTarget,
  updateSalesTarget,
} from "../../api/salesTargets";
import { getContacts } from "../../api/contacts";
import { getLeads } from "../../api/leads";
import { getAccounts } from "../../api/accounts";

const EMPTY_FORM = {
  name: "",
  assigned_user: "",
  team: "",
  target_amount: "",
  achieved_amount: "",
  start_date: "",
  end_date: "",
  status: "Active",
  description: "",
  contact_ids: [],
  lead_ids: [],
  account_ids: [],
};

/* Small self-contained multi-select — checkbox list behind a trigger button.
   No external UI library needed, matches the plain-input styling this
   drawer already uses. */
const MultiSelect = ({ label, placeholder, options, selectedIds, onChange, disabled, loading, getLabel }) => {
  const [open, setOpen] = useState(false);

  const toggleId = (id) => {
    if (disabled) return;
    const next = selectedIds.includes(id)
      ? selectedIds.filter((i) => i !== id)
      : [...selectedIds, id];
    onChange(next);
  };

  return (
    <div className="field st-multiselect">
      <label>{label}</label>
      <div
        className={`st-multiselect-trigger ${disabled ? "is-disabled" : ""}`}
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        <span className={selectedIds.length === 0 ? "st-multiselect-placeholder" : ""}>
          {selectedIds.length === 0 ? placeholder : `${selectedIds.length} selected`}
        </span>
        <span className="st-multiselect-chevron">▾</span>
      </div>

      {open && !disabled && (
        <div className="st-multiselect-panel">
          {loading ? (
            <div className="st-multiselect-empty">Loading…</div>
          ) : options.length === 0 ? (
            <div className="st-multiselect-empty">No options available</div>
          ) : (
            options.map((opt) => (
              <label key={opt.id} className="st-multiselect-option">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(opt.id)}
                  onChange={() => toggleId(opt.id)}
                />
                <span>{getLabel(opt)}</span>
              </label>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const SalesTargetDrawer = ({ mode, target, onClose, refresh }) => {
  const isView = mode === "view";

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [contactOptions, setContactOptions] = useState([]);
  const [leadOptions, setLeadOptions] = useState([]);
  const [accountOptions, setAccountOptions] = useState([]);

  useEffect(() => {
    if (target) {
      setForm({
        ...EMPTY_FORM,
        ...target,
        contact_ids: target.contact_ids || [],
        lead_ids: target.lead_ids || [],
        account_ids: target.account_ids || [],
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [target]);

  // Load the pickers' options once when the drawer opens
  useEffect(() => {
    let cancelled = false;
    setLoadingOptions(true);

    Promise.all([
      getContacts().catch(() => ({ data: [] })),
      getLeads().catch(() => ({ data: [] })),
      getAccounts().catch(() => ({ data: [] })),
    ]).then(([contactsRes, leadsRes, accountsRes]) => {
      if (cancelled) return;
      setContactOptions(contactsRes.data || []);
      setLeadOptions(leadsRes.data || []);
      setAccountOptions(accountsRes.data || []);
      setLoadingOptions(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      alert("Target name is required");
      return;
    }

    const payload = {
      ...form,
      target_amount: form.target_amount === "" ? null : Number(form.target_amount),
      achieved_amount: form.achieved_amount === "" ? 0 : Number(form.achieved_amount),
      contact_ids: form.contact_ids || [],
      lead_ids: form.lead_ids || [],
      account_ids: form.account_ids || [],
    };

    try {
      setSaving(true);
      if (mode === "edit") {
        await updateSalesTarget(target.id, payload);
      } else {
        await createSalesTarget(payload);
      }
      refresh();
      onClose();
    } catch (err) {
      console.error("Sales target save failed:", err);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        (err.request && !err.response
          ? "Could not reach the server. Check your connection or that the backend is running."
          : null) ||
        err.message ||
        "Failed to save sales target";
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === "create"
      ? "New Sales Target"
      : mode === "edit"
      ? "Edit Sales Target"
      : "View Sales Target";

  return (
    <div className="drawer st-drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Sales Target</span>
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
          <label>Target Name</label>
          <input
            name="name"
            value={form.name}
            placeholder="e.g. Q3 Sales Target – Team A"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="grid">
          <div className="field">
            <label>Assigned User</label>
            <input
              name="assigned_user"
              value={form.assigned_user}
              placeholder="e.g. Vikram Malhotra"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>Team</label>
            <input
              name="team"
              value={form.team}
              placeholder="e.g. Sales Team A"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label>Target Amount</label>
            <input
              name="target_amount"
              value={form.target_amount ?? ""}
              placeholder="e.g. 50000"
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>Achieved Amount</label>
            <input
              name="achieved_amount"
              value={form.achieved_amount ?? ""}
              placeholder="e.g. 12000"
              onChange={handleChange}
              disabled={isView}
            />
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

        <div className="field">
          <label>Status</label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            disabled={isView}
          >
            <option>Active</option>
            <option>Completed</option>
            <option>Missed</option>
          </select>
        </div>

        <div className="grid">
          <MultiSelect
            label="Contacts"
            placeholder="Select contacts..."
            options={contactOptions}
            selectedIds={form.contact_ids}
            onChange={(ids) => setForm((prev) => ({ ...prev, contact_ids: ids }))}
            disabled={isView}
            loading={loadingOptions}
            getLabel={(c) => c.full_name}
          />
          <MultiSelect
            label="Leads"
            placeholder="Select leads..."
            options={leadOptions}
            selectedIds={form.lead_ids}
            onChange={(ids) => setForm((prev) => ({ ...prev, lead_ids: ids }))}
            disabled={isView}
            loading={loadingOptions}
            getLabel={(l) => l.full_name || l.name}
          />
        </div>

        <MultiSelect
          label="Accounts"
          placeholder="Select accounts..."
          options={accountOptions}
          selectedIds={form.account_ids}
          onChange={(ids) => setForm((prev) => ({ ...prev, account_ids: ids }))}
          disabled={isView}
          loading={loadingOptions}
          getLabel={(a) => a.name}
        />

        <div className="field">
          <label>Description</label>
          <textarea
            name="description"
            value={form.description || ""}
            onChange={handleChange}
            disabled={isView}
            rows={4}
            className="st-textarea"
          />
        </div>
      </div>

      <div className="drawer-footer">
        <button className="btn-outline" onClick={onClose} disabled={saving}>Cancel</button>

        {mode !== "view" && (
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving && <span className="btn-spinner" />}
            {saving ? "Saving..." : "Save Target"}
          </button>
        )}
      </div>
    </div>
  );
};

export default SalesTargetDrawer;