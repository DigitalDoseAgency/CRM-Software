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
    <div className="kb-view">
      <div className="kb-loading">
        <div className="kb-spinner"></div>
        <p>Loading article...</p>
      </div>
    </div>
  );

  return (
    <div className="kb-view">
      <button className="kb-back-link" onClick={() => navigate("/knowledge-base")}>
        &lt; Knowledge Base
      </button>

      <div className="kb-header">
        <h2>{article.name}</h2>
        <button className="na-back" onClick={() => navigate(`/knowledge-base/edit/${id}`)}>
          Edit
        </button>
      </div>

      <div className="kb-summary-card">
        <div className="kb-summary-grid">
          <div className="kb-summary-item"><label>Status</label><div>{article.status}</div></div>
          <div className="kb-summary-item"><label>Language</label><div>{article.language}</div></div>
          <div className="kb-summary-item"><label>Publish Date</label><div>{article.publish_date}</div></div>
          <div className="kb-summary-item"><label>Categories</label><div>{article.categories?.map(c => c.name).join(", ") || "-"}</div></div>
          <div className="kb-summary-item"><label>Portals</label><div>{article.portals?.map(p => p.name).join(", ") || "-"}</div></div>
          <div className="kb-summary-item">
            <label>Assigned To</label>
            <div>{article.assigned_user_name || "Unassigned"}</div>
          </div>
        </div>
      </div>

      <div className="kb-summary-card">
        <div className="kb-card-title">Content</div>
        <div className="kb-content" dangerouslySetInnerHTML={{ __html: article.content }} />
      </div>
    </div>
  );
};

export default InvoiceView;