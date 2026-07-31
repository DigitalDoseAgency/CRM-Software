import React, { useEffect, useState, useCallback, useRef } from "react";
import { RefreshCw, Rss } from "lucide-react";
import { getStream } from "../api/activity";
import { supabase } from "../supabaseClient";
import {
  humanizeEntity,
  humanizeField,
  normalizeAction,
  ACTION_VERB,
  ACTION_DOT_CLASS,
  formatClock,
  groupByDay,
  getInitials,
} from "../components/stream/streamUtils";
import "../styles/stream.css";

const StreamItem = ({ entry, isNew }) => {
  const action = normalizeAction(entry.action);
  const isFieldUpdate = action === "updated" && entry.field;

  return (
    <div className={`st-item${isNew ? " st-item-new" : ""}`}>
      <div className="st-avatar">{getInitials(entry.actor_name)}</div>
      <div className="st-body">
        <div className="st-item-row">
          <div className="st-line">
            <span className={`st-dot ${ACTION_DOT_CLASS[action] || ""}`} />
            <span className="st-actor">{entry.actor_name}</span>{" "}
            <span className="st-verb">{ACTION_VERB[action] || entry.action}</span>{" "}
            <span className="st-entity-type">{humanizeEntity(entry.entity_type)}</span>{" "}
            <span className="st-entity-name">{entry.entity_name || "Untitled"}</span>
            {entry.related_name && (
              <span className="st-related">
                {" "}related to {humanizeEntity(entry.related_type)}{" "}
                <span className="st-related-name">{entry.related_name}</span>
              </span>
            )}
          </div>
          <div className="st-time" title={entry.created_at}>
            {formatClock(entry.created_at)}
          </div>
        </div>

        {isFieldUpdate && (
          <div className="st-meta-row">
            <span className="st-field-label">{humanizeField(entry.field)}</span>
            {entry.old_value && (
              <>
                <span className="st-chip st-chip-old">{entry.old_value}</span>
                <span className="st-chip-arrow">→</span>
              </>
            )}
            <span className="st-chip st-chip-new">{entry.new_value || "—"}</span>
          </div>
        )}
      </div>
    </div>
  );
};

const Stream = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [live, setLive] = useState(false);
  const [newIds, setNewIds] = useState(() => new Set());

  const debounceRef = useRef(null);
  const knownIdsRef = useRef(new Set());

  const loadData = useCallback(async (isRefresh = false, isSilent = false) => {
    try {
      if (isRefresh && !isSilent) setRefreshing(true);
      if (!isRefresh) setLoading(true);

      const res = await getStream();
      const rows = res.data || [];

      if (isSilent) {
        // Figure out which ids are brand new since last load, so we can
        // give them a brief highlight instead of just popping the whole list.
        const freshIds = rows
          .filter((r) => !knownIdsRef.current.has(r.id))
          .map((r) => r.id);
        if (freshIds.length) {
          setNewIds(new Set(freshIds));
          setTimeout(() => setNewIds(new Set()), 4000);
        }
      }

      knownIdsRef.current = new Set(rows.map((r) => r.id));
      setEntries(rows);
    } catch (err) {
      console.error("Failed to fetch stream", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Realtime: any INSERT on activity_logs triggers a debounced, silent
  // re-fetch of /api/stream. We re-fetch (rather than trust the raw
  // payload) so the existing team/actor scoping in the Flask route stays
  // the single source of truth for who should see what.
  useEffect(() => {
    if (!supabase) return undefined;

    const scheduleRefresh = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        loadData(true, true);
      }, 500);
    };

    const channel = supabase
      .channel("activity-stream")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activity_logs" },
        scheduleRefresh
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
      });

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const grouped = groupByDay(entries);
  const dayLabels = Object.keys(grouped);

  return (
    <div className="crm-container">
      <div className="crm-header">
        <div>
          <h2>Stream</h2>
          <p className="crm-subtitle">
            A live feed of activity across your teams and records.
          </p>
        </div>

        <div className="crm-actions">
          {supabase && (
            <span className={`st-live-pill ${live ? "is-live" : ""}`}>
              <span className="st-live-dot" />
              {live ? "Live" : "Connecting…"}
            </span>
          )}
          <button
            className={`btn-outline st-refresh-btn ${refreshing ? "is-spinning" : ""}`}
            onClick={() => loadData(true)}
            disabled={refreshing}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      <div className="st-card">
        {loading ? (
          <div className="table-loading">
            <div className="loading-spinner" />
            Loading stream...
          </div>
        ) : dayLabels.length === 0 ? (
          <div className="st-empty">
            <div className="st-empty-icon">
              <Rss size={22} />
            </div>
            <div className="st-empty-title">No activity yet</div>
            <div className="st-empty-sub">
              Updates to your projects, tasks, and records will show up here.
            </div>
          </div>
        ) : (
          dayLabels.map((label) => (
            <div key={label} className="st-day-group">
              <div className="st-day-head">{label}</div>
              {grouped[label].map((entry) => (
                <StreamItem key={entry.id} entry={entry} isNew={newIds.has(entry.id)} />
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Stream;
