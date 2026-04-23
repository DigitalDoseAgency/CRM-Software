import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getArticle } from "../../api/knowledgebase";

const InvoiceView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);

  useEffect(() => {
    const load = async () => {
      const data = await getArticle(id);
      setArticle(data);
    };
    load();
  }, [id]);

  if (!article) return <div style={{ padding: 20 }}>Loading...</div>;

  return (
    <div className="kb-view">
      <div className="kb-topbar">
        <h2>Knowledge Base &gt; Invoice</h2>
        <button onClick={() => navigate(`/knowledge-base/edit/${id}`)}>
          Edit
        </button>
      </div>

      <div className="kb-summary">
        <div>Name: {article.name}</div>
        <div>Category: {article.category}</div>
        <div>Publish Date: {article.published_date}</div>
        <div>Language: {article.language}</div>
        <div>Portals: {article.portals}</div>
        <div>Status: {article.status}</div>
        <div>Expiration Date: {article.expiration_date}</div>
      </div>

      <div
        className="kb-content"
        dangerouslySetInnerHTML={{ __html: article.content }}
      />
    </div>
  );
};

export default InvoiceView;