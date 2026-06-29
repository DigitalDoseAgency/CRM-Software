import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getArticle } from "../../api/knowledgebase";
import "../../styles/KnowledgeBase.css";

const InvoiceView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getArticle(id);
        setArticle(data);
      } catch (err) { console.error(err); }
    };
    load();
  }, [id]);

  if (!article) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "100px 0" }}>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
      <div style={{ width: "40px", height: "40px", border: "4px solid #f3f3f3", borderTop: "4px solid #b71c1c", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
      <p style={{ marginTop: "15px", color: "#666", fontWeight: "500" }}>Loading article...</p>
    </div>
  );

  return (
    <div className="kb-view">
      <div className="kb-breadcrumb" onClick={() => navigate("/knowledge-base")} style={{ cursor: "pointer", color: "#b71c1c", marginBottom: "15px", fontWeight: "bold" }}>
        &lt; Knowledge Base
      </div>

      <div className="na-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0 }}>{article.name}</h2>
        <button 
          className="na-back" 
          onClick={() => navigate(`/knowledge-base/edit/${id}`)}
          style={{ padding: "8px 16px", background: "#333", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
        >
          Edit
        </button>
      </div>

      <div className="kb-summary-card" style={{ background: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", marginBottom: "20px" }}>
        <div className="kb-summary-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
          <div className="kb-summary-item"><label style={{ color: "#888", fontSize: "0.9em" }}>Status</label><div style={{ fontWeight: "500" }}>{article.status}</div></div>
          <div className="kb-summary-item"><label style={{ color: "#888", fontSize: "0.9em" }}>Language</label><div style={{ fontWeight: "500" }}>{article.language}</div></div>
          <div className="kb-summary-item"><label style={{ color: "#888", fontSize: "0.9em" }}>Publish Date</label><div style={{ fontWeight: "500" }}>{article.publish_date}</div></div>
          <div className="kb-summary-item"><label style={{ color: "#888", fontSize: "0.9em" }}>Categories</label><div style={{ fontWeight: "500" }}>{article.categories?.map(c => c.name).join(", ") || "-"}</div></div>
          <div className="kb-summary-item"><label style={{ color: "#888", fontSize: "0.9em" }}>Portals</label><div style={{ fontWeight: "500" }}>{article.portals?.map(p => p.name).join(", ") || "-"}</div></div>
          <div className="kb-summary-item">
            <label style={{ color: "#888", fontSize: "0.9em" }}>Assigned To</label>
            <div style={{ fontWeight: "500" }}>{article.assigned_user_name || "Unassigned"}</div>
          </div>
        </div>
      </div>

      <div className="kb-summary-card" style={{ background: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
        <div className="na-card-title" style={{ fontSize: "1.2em", fontWeight: "bold", marginBottom: "15px", borderBottom: "1px solid #eee", paddingBottom: "10px" }}>Content</div>
        <div className="kb-content" dangerouslySetInnerHTML={{ __html: article.content }} style={{ lineHeight: "1.6", color: "#444" }} />
      </div>
    </div>
  );
};

export default InvoiceView;