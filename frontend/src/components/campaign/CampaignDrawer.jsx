import React, { useEffect, useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import {
  createCampaign,
  updateCampaign,
} from "../../api/campaigns";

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
  });

  useEffect(() => {
    if (campaign) {
      setForm(campaign);
    }
  }, [campaign]);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    if (mode === "edit") {
      await updateCampaign(campaign.id, form);
    } else {
      await createCampaign(form);
    }
    refresh();
    onClose();
  };

  return (
    <div className="drawer">
      <div className="drawer-header">
        <h3>
          {mode === "create"
            ? "New Campaign"
            : mode === "edit"
            ? "Edit Campaign"
            : "View Campaign"}
        </h3>

        <button onClick={onClose}>✕</button>
      </div>

      <div className="drawer-body">
        <input
          name="name"
          value={form.name}
          placeholder="Name"
          onChange={handleChange}
          disabled={isView}
        />

        <div className="grid">
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            disabled={isView}
          >
            <option value="">Status</option>
            <option>Planned</option>
            <option>Active</option>
            <option>Completed</option>
          </select>

          <select
            name="type"
            value={form.type}
            onChange={handleChange}
            disabled={isView}
          >
            <option value="">Type</option>
            <option>Email</option>
            <option>Social</option>
            <option>Ads</option>
          </select>
        </div>

        <div className="grid">
          <input
            type="date"
            name="start_date"
            value={form.start_date || ""}
            onChange={handleChange}
            disabled={isView}
          />
          <input
            type="date"
            name="end_date"
            value={form.end_date || ""}
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <input
          name="budget"
          value={form.budget}
          placeholder="Budget"
          onChange={handleChange}
          disabled={isView}
        />

        <ReactQuill
          value={form.description || ""}
          onChange={(val) =>
            !isView && setForm({ ...form, description: val })
          }
          readOnly={isView}
        />
      </div>

      <div className="drawer-footer">
        <button onClick={onClose}>Cancel</button>

        {mode !== "view" && (
          <button className="btn-primary" onClick={handleSubmit}>
            Save
          </button>
        )}
      </div>
    </div>
  );
};

export default CampaignDrawer;