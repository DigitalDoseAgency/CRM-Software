import React, { useEffect, useState } from "react";
import {
  getCampaigns,
  deleteCampaign,
} from "../api/campaigns";
import CampaignDrawer from "../components/campaign/CampaignDrawer";
import CampaignView from "../components/campaign/CampaignView";
import { STATUS_CLASS, TYPE_CLASS, formatDate } from "../components/campaign/campaignUtils";
import { useCurrentUser, isAdminRole } from "../hooks/useCurrentUser";
import "../styles/campaigns.css";

const Campaigns = () => {
  const { user } = useCurrentUser();
  const canManage = isAdminRole(user?.role);

  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewCampaign, setViewCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create",
    campaign: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async (updatedId = null) => {
    try {
      setLoading(true);
      const res = await getCampaigns();
      setData(res);
      
      // If we just edited a specific campaign, keep its detail view open with fresh data
      if (updatedId) {
        const refreshedCurrent = res.find(c => String(c.id) === String(updatedId));
        if (refreshedCurrent) {
          setViewCampaign(refreshedCurrent);
        }
      }
    } catch (err) {
      console.error("Failed to fetch campaigns", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    );
  };

  const handleDelete = async () => {
    if (selected.length === 0) return;
    for (let id of selected) {
      await deleteCampaign(id);
    }
    setSelected([]);
    loadData();
  };

  const closeDrawer = () => {
    setDrawer({ ...drawer, open: false });
  };

  return (
    <div className="crm-container">
      {viewCampaign ? (
        <CampaignView
          campaign={viewCampaign}
          canManage={canManage}
          onBack={() => setViewCampaign(null)}
          onEdit={() =>
            setDrawer({ open: true, mode: "edit", campaign: viewCampaign })
          }
        />
      ) : (
        <>
          <div className="crm-header">
            <div>
              <h2>All Campaigns</h2>
              <p className="crm-subtitle">Track and manage every marketing campaign in one place.</p>
            </div>

            <div className="crm-actions">
              <div className="crm-search-wrap">
                <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  placeholder="Search campaigns"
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
                    setDrawer({ open: true, mode: "create", campaign: null })
                  }
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  New Campaign
                </button>
              )}
            </div>
          </div>

          <div className="crm-table-card">
            <div className="crm-table">
              <div className="crm-row header">
                <div></div>
                <div>Name</div>
                <div>Status</div>
                <div>Type</div>
                <div>Date</div>
              </div>

              {loading ? (
                <div className="cv-loading">
                  <span className="cv-spinner" />
                  <span>Loading campaigns...</span>
                </div>
              ) : filteredData.length > 0 ? (
                filteredData.map((c) => (
                  <div
                    key={c.id}
                    className={`crm-row ${selected.includes(c.id) ? "is-selected" : ""}`}
                    onClick={() => setViewCampaign(c)}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      {canManage && (
                        <input
                          type="checkbox"
                          checked={selected.includes(c.id)}
                          onChange={() => toggleSelect(c.id)}
                        />
                      )}
                    </div>

                    <div className="link">
                      {c.name}
                    </div>

                    <div>
                      <span className={`badge ${STATUS_CLASS[c.status] || "badge-default"}`}>
                        {c.status || "--"}
                      </span>
                    </div>
                    <div>
                      <span className={`type-pill ${TYPE_CLASS[c.type] || ""}`}>
                        <i className="type-dot" />
                        {c.type || "--"}
                      </span>
                    </div>
                    <div className="crm-date">{formatDate(c.start_date)}</div>
                  </div>
                ))
              ) : (
                <div className="crm-empty">
                  <p>No campaigns found.</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {drawer.open && canManage && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <CampaignDrawer
            {...drawer}
            onClose={closeDrawer}
            refresh={() => loadData(drawer.campaign?.id)}
          />
        </>
      )}
    </div>
  );
};

export default Campaigns;