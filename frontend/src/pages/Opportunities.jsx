import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/opportunities.css";
import { getOpportunities } from "../api/opportunities";
import OpportunitiesToolbar from "../components/opportunities/OpportunitiesToolbar";

const PIPELINE_STAGES = [
  "Prospecting",
  "Qualification",
  "Proposal",
  "Negotiation",
  "Closed Won"
];

const STAGE_THEMES = {
  "Prospecting":   { color: "#0369a1", bg: "#e0f2fe" },
  "Qualification": { color: "#4338ca", bg: "#ede9fe" },
  "Proposal":      { color: "#7c3aed", bg: "#f3e8ff" },
  "Negotiation":   { color: "#b45309", bg: "#fef3c7" },
  "Closed Won":    { color: "#0a7c42", bg: "#dcf5e9" }
};

const Opportunities = () => {
  const navigate = useNavigate();
  const [opportunities, setOpportunities] = useState([]);
  const [search, setSearch]               = useState("");
  const [loading, setLoading]             = useState(true);

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      const res = await getOpportunities();
      setOpportunities(res.data);
    } catch (err) {
      console.error("Failed to fetch opportunities", err);
    } finally {
      setLoading(false);
    }
  };

  const getStageTotalRevenue = (stageName) => {
    return opportunities
      .filter((o) => String(o.stage).toLowerCase() === stageName.toLowerCase())
      .filter((o) => [o.name, o.account_name, o.stage].join(" ").toLowerCase().includes(search.toLowerCase()))
      .reduce((sum, current) => {
        const parsedVal = parseFloat(String(current.amount).replace(/[^0-9.]/g, "")) || 0;
        return sum + parsedVal;
      }, 0);
  };

  const formatCurrencyValue = (num) => {
    return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatCardDate = (dateStr) => {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", { month: "short", day: "2-digit" });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="table-loading">
        <div className="loading-spinner" />
        Loading opportunities pipeline...
      </div>
    );
  }

  return (
    <div className="opp-page">
      <div className="opp-scroll">

        {/* Header Block Layout */}
        <div className="opp-header">
          <div className="opp-title-row">
            <span className="opp-dot" />
            <h2 className="opp-title">Opportunities</h2>
          </div>
        </div>

        {/* CRM Pipeline Toolbar */}
        <OpportunitiesToolbar
          search={search}
          onSearch={setSearch}
          selected={new Set()}
          onDelete={() => {}}
        />

        {/* ── THE INTERACTIVE KANBAN BOARD ── */}
        <div className="kanban-board-container">
          {PIPELINE_STAGES.map((stage) => {
            const currentStageItems = opportunities.filter(
              (o) => String(o.stage).toLowerCase() === stage.toLowerCase() &&
                     [o.name, o.account_name, o.stage].join(" ").toLowerCase().includes(search.toLowerCase())
            );
            const meta = STAGE_THEMES[stage];

            return (
              <div key={stage} className="kanban-column-wrapper">
                
                {/* Column Node Header Grid Banner */}
                <div className="kanban-stage-header">
                  <div className="kanban-stage-meta-row">
                    <span className="kanban-stage-title-text">{stage}</span>
                    <span 
                      className="kanban-stage-badge-count"
                      style={{ background: meta.bg, color: meta.color }}
                    >
                      {currentStageItems.length}
                    </span>
                  </div>
                  <div className="kanban-stage-revenue-sum">
                    {formatCurrencyValue(getStageTotalRevenue(stage))}
                  </div>
                </div>

                {/* Card Lanes Scroller Stack */}
                <div className="kanban-cards-stack-list">
                  {currentStageItems.map((opp) => (
                    <div 
                      key={opp.id} 
                      className="kanban-deal-card-item"
                      onClick={() => navigate(`/opportunities/${opp.id}`)}
                    >
                      {/* Deal Title */}
                      <h4 className="kanban-card-deal-title" title={opp.name}>
                        {opp.name}
                      </h4>
                      
                      {/* Deal Financial Value */}
                      <div className="kanban-card-deal-amount-label">
                        {formatCurrencyValue(parseFloat(String(opp.amount).replace(/[^0-9.]/g, "")) || 0)}
                      </div>

                      {/* Decoupled Footer Block Layout (Stops date collisions forever) */}
                      <div className="kanban-card-footer-meta-row">
                        <div className="kanban-card-account-link" title={opp.account_name || "No Account Assigned"}>
                          <span className="kanban-account-indicator-dot" />
                          {opp.account_name || "No Account Assigned"}
                        </div>
                        <div className="kanban-card-date-stamp">
                          {formatCardDate(opp.close_date)}
                        </div>
                      </div>
                    </div>
                  ))}

                  {currentStageItems.length === 0 && (
                    <div className="kanban-empty-placeholder">
                      No current deals
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};

export default Opportunities;