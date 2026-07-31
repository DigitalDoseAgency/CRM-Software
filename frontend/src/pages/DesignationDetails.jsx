import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDesignation } from "../api/designations";
import "../styles/designations.css";

const PageLoader = () => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "50px" }}>
    <div
      style={{
        width: "40px",
        height: "40px",
        border: "4px solid #f3f3f3",
        borderTop: "4px solid #c0392b",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
      }}
    ></div>
    <p style={{ marginTop: "12px", fontSize: "14px", fontWeight: "600", color: "#6b7280" }}>
      Loading designation...
    </p>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

const DesignationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getDesignation(id)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="dh-container"><PageLoader /></div>;
  if (!data) return <div className="dh-container">Designation not found.</div>;

  return (
    <div className="dh-container">
      <div className="dh-detail-page">
        <div className="dh-breadcrumb">
          <button className="dh-back-link" onClick={() => navigate(-1)}>
            &larr; Designations
          </button>
          <span className="dh-breadcrumb-sep">/</span>
          <span className="dh-breadcrumb-current">{data.name}</span>
        </div>

        <div className="dh-detail-card">
          <h2>{data.name}</h2>
          <div className="dh-detail-grid">
            <div className="dh-detail-field">
              <span className="dh-detail-label">Parent Designation</span>
              <span className={`dh-detail-value ${!data.parent_designation ? "dh-muted" : ""}`}>
                {data.parent_designation || "Not set"}
              </span>
            </div>

            <div className="dh-detail-field">
              <span className="dh-detail-label">Status</span>
              <span
                className={`dh-badge ${
                  data.status === "Active" ? "dh-badge-active" : "dh-badge-inactive"
                }`}
              >
                {data.status}
              </span>
            </div>

            <div className="dh-detail-field">
              <span className="dh-detail-label">Created At</span>
              <span className="dh-detail-value">
                {data.created_at ? new Date(data.created_at).toLocaleDateString() : "-"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DesignationDetails;