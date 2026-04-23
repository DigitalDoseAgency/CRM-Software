import React, { useEffect, useState } from "react";
import {
  getCampaigns,
  deleteCampaign,
} from "../../api/campaigns";
import CampaignDrawer from "./CampaignDrawer";
import "../../styles/campaigns.css";

const Campaigns = () => {
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create", // create | edit | view
    campaign: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const res = await getCampaigns();
    setData(res);
  };

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    );
  };

  const handleDelete = async () => {
    for (let id of selected) {
      await deleteCampaign(id);
    }
    setSelected([]);
    loadData();
  };

  return (
    <div className="crm-container">
      {/* HEADER */}
      <div className="crm-header">
        <h2>All Campaigns</h2>

        <div className="crm-actions">
          <input placeholder="Search" className="crm-search" />

          <button className="btn-outline" onClick={handleDelete}>
            Delete
          </button>

          <button
            className="btn-primary"
            onClick={() =>
              setDrawer({ open: true, mode: "create", campaign: null })
            }
          >
            New Campaigns
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="crm-table">
        <div className="crm-row header">
          <div></div>
          <div>Name</div>
          <div>Status</div>
          <div>Type</div>
          <div>Date</div>
        </div>

        {data.map((c) => (
          <div
            key={c.id}
            className="crm-row"
            onClick={() =>
              setDrawer({ open: true, mode: "view", campaign: c })
            }
          >
            <div>
              <input
                type="checkbox"
                checked={selected.includes(c.id)}
                onChange={(e) => {
                  e.stopPropagation();
                  toggleSelect(c.id);
                }}
              />
            </div>

            <div
              className="link"
              onClick={(e) => {
                e.stopPropagation();
                setDrawer({ open: true, mode: "edit", campaign: c });
              }}
            >
              {c.name}
            </div>

            <div>{c.status}</div>
            <div>{c.type}</div>
            <div>{c.start_date}</div>
          </div>
        ))}
      </div>

      {/* DRAWER */}
      {drawer.open && (
        <CampaignDrawer
          {...drawer}
          onClose={() => setDrawer({ ...drawer, open: false })}
          refresh={loadData}
        />
      )}
    </div>
  );
};

export default Campaigns;