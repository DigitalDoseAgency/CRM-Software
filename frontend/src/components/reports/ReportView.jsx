import React, { useEffect, useState, useCallback } from "react";
import { runReport } from "../../api/reports";
import { LIST_COLUMNS, formatDateTime } from "./reportUtils";
import { usePermissions } from "../../hooks/usePermissions";

const CHART_COLORS = ["#c0392b", "#2563eb", "#f59e0b", "#10b981", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

/* Rounds a raw data max up to a clean, evenly-divisible axis max so gridlines
   land on whole, evenly-spaced numbers (0, 3, 6, 9, 12 — not 0, 2, 5, 7, 9). */
const niceAxisMax = (rawMax, ticks = 4) => {
  const v = Math.max(1, rawMax);
  const step = Math.max(1, Math.ceil(v / ticks));
  return { max: step * ticks, step };
};

/* ───────────────────────── shared cartesian helpers ───────────────────────── */

const CartesianGrid = ({ width, height, padding, maxVal, step, yTicks = 4 }) => {
  const innerH = height - padding.top - padding.bottom;
  const lines = Array.from({ length: yTicks + 1 }, (_, i) => {
    const v = step * i;
    const y = padding.top + innerH - (v / maxVal) * innerH;
    return { v, y };
  });
  return (
    <>
      {lines.map((g, i) => (
        <g key={i}>
          <line x1={padding.left} x2={width - padding.right} y1={g.y} y2={g.y} className="rp-chart-grid" />
          <text x={padding.left - 8} y={g.y + 4} textAnchor="end" className="rp-chart-axis-label">{g.v}</text>
        </g>
      ))}
    </>
  );
};

/* ───────────────────────── column / line / area / ribbon ───────────────────────── */

const TrendChart = ({ labels, series, mode }) => {
  const width = 700;
  const isDense = labels.length > 7;
  const height = isDense ? 300 : 280;
  const padding = { top: 20, right: 24, bottom: isDense ? 58 : 36, left: 44 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  // With a single bucket there's no "distance between points" — center it
  // instead of collapsing everything onto padding.left + innerW (the old
  // corner bug). With 2+ points, space them evenly across the inner width.
  const singlePoint = labels.length <= 1;
  const stepX = singlePoint ? 0 : innerW / (labels.length - 1);
  const slot = singlePoint ? innerW : innerW / labels.length;

  const totalsPerLabel = labels.map((_, i) => series.reduce((sum, s) => sum + (s.data[i] || 0), 0));
  const stackedRawMax = Math.max(1, ...totalsPerLabel);
  const seriesRawMax = Math.max(1, ...series.flatMap((s) => s.data));
  const rawMax = mode === "stacked_area" || mode === "column" ? stackedRawMax : seriesRawMax;
  const { max: maxVal, step } = niceAxisMax(rawMax);

  const yOf = (v) => padding.top + innerH - (v / maxVal) * innerH;
  const xOf = (i) => (singlePoint ? padding.left + innerW / 2 : padding.left + stepX * i);

  let stackedData = null;
  if (mode === "stacked_area") {
    let running = new Array(labels.length).fill(0);
    stackedData = series.map((s) => {
      const bottom = [...running];
      running = running.map((v, i) => v + (s.data[i] || 0));
      return { name: s.name, bottom, top: [...running] };
    });
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="rp-chart-svg" preserveAspectRatio="xMidYMid meet">
      <CartesianGrid width={width} height={height} padding={padding} maxVal={maxVal} step={step} />

      {labels.map((label, i) => (
        <text
          key={label}
          x={xOf(i)}
          y={height - (isDense ? 26 : 10)}
          textAnchor={isDense ? "end" : "middle"}
          className="rp-chart-axis-label"
          transform={isDense ? `rotate(-35 ${xOf(i)} ${height - 26})` : undefined}
        >
          {label}
        </text>
      ))}

      {mode === "column" && (() => {
        const groupWidth = Math.min(slot * 0.6, 70);
        const barWidth = groupWidth / series.length;
        return series.map((s, si) => (
          <g key={s.name}>
            {s.data.map((v, i) => {
              const x = xOf(i) - groupWidth / 2 + si * barWidth;
              const y = yOf(v);
              const h = Math.max(yOf(0) - y, 0);
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width={Math.max(barWidth - 3, 2)}
                  height={h}
                  fill={CHART_COLORS[si % CHART_COLORS.length]}
                  rx="2"
                />
              );
            })}
          </g>
        ));
      })()}

      {mode === "stacked_area" && stackedData.map((s, si) => {
        const topPts = s.top.map((v, i) => `${xOf(i)},${yOf(v)}`);
        const bottomPts = s.bottom.map((v, i) => `${xOf(i)},${yOf(v)}`).reverse();
        const points = [...topPts, ...bottomPts].join(" ");
        return (
          <polygon
            key={s.name}
            points={points}
            fill={CHART_COLORS[si % CHART_COLORS.length]}
            opacity="0.78"
            stroke={CHART_COLORS[si % CHART_COLORS.length]}
            strokeWidth="1"
          />
        );
      })}

      {mode === "area" && series.map((s, si) => {
        const linePts = s.data.map((v, i) => `${xOf(i)},${yOf(v)}`).join(" ");
        const areaPts = `${xOf(0)},${yOf(0)} ${linePts} ${xOf(labels.length - 1)},${yOf(0)}`;
        return (
          <g key={s.name}>
            <polygon points={areaPts} fill={CHART_COLORS[si % CHART_COLORS.length]} opacity="0.22" />
            <polyline points={linePts} fill="none" stroke={CHART_COLORS[si % CHART_COLORS.length]} strokeWidth="2.5" />
          </g>
        );
      })}

      {mode === "line" && series.map((s, si) => {
        const color = CHART_COLORS[si % CHART_COLORS.length];
        const points = s.data.map((v, i) => `${xOf(i)},${yOf(v)}`).join(" ");
        return (
          <g key={s.name}>
            <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" />
            {s.data.map((v, i) => (
              <circle key={i} cx={xOf(i)} cy={yOf(v)} r="3" fill={color} />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

/* ───────────────────────── pie / donut ───────────────────────── */

const polarToCartesian = (cx, cy, r, angleDeg) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const arcPath = (cx, cy, r, startAngle, endAngle) => {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
};

const PieChart = ({ labels, values, donut }) => {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 8;
  const total = Math.max(1, values.reduce((a, b) => a + b, 0));

  let cursor = 0;
  const slices = values.map((v, i) => {
    const angle = (v / total) * 360;
    const path = arcPath(cx, cy, r, cursor, cursor + angle);
    const slice = { path, color: CHART_COLORS[i % CHART_COLORS.length], label: labels[i], value: v };
    cursor += angle;
    return slice;
  });

  return (
    <div className="rp-pie-wrap">
      <svg viewBox={`0 0 ${size} ${size}`} className="rp-pie-svg">
        {slices.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} stroke="#ffffff" strokeWidth="1.5" />
        ))}
        {donut && <circle cx={cx} cy={cy} r={r * 0.55} className="rp-donut-hole" />}
      </svg>
      <div className="rp-chart-legend rp-chart-legend-col">
        {slices.map((s, i) => (
          <span key={i} className="rp-chart-legend-item">
            <i style={{ background: s.color }} />
            {s.label} — {s.value} ({total ? Math.round((s.value / total) * 100) : 0}%)
          </span>
        ))}
      </div>
    </div>
  );
};

/* ───────────────────────── funnel ───────────────────────── */

const FunnelChart = ({ labels, values }) => {
  const width = 700;
  const rowH = 62;
  const barH = 30;
  const height = Math.max(1, labels.length) * rowH + 16;
  const maxVal = Math.max(1, ...values);
  const centerX = width / 2;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="rp-chart-svg rp-funnel-svg" preserveAspectRatio="xMidYMid meet">
      {values.map((v, i) => {
        // never let bar width depend on label length — the label lives
        // above the bar, not inside it, so narrow bars never clip text.
        const w = Math.max(36, (v / maxVal) * (width - 160));
        const rowTop = 12 + i * rowH;
        const barY = rowTop + 20;
        const x = centerX - w / 2;
        const pct = maxVal ? Math.round((v / maxVal) * 100) : 0;
        return (
          <g key={i}>
            <text x={centerX} y={rowTop + 12} textAnchor="middle" className="rp-funnel-caption">
              {labels[i]} — {v} ({pct}%)
            </text>
            <rect x={x} y={barY} width={w} height={barH} rx="6" fill={CHART_COLORS[i % CHART_COLORS.length]} />
          </g>
        );
      })}
    </svg>
  );
};

/* ───────────────────────── waterfall ───────────────────────── */

const WaterfallChart = ({ labels, values }) => {
  const width = 700;
  const isDense = labels.length > 7;
  const height = isDense ? 300 : 280;
  const padding = { top: 20, right: 20, bottom: isDense ? 58 : 46, left: 44 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  let running = 0;
  const bars = values.map((v) => {
    const start = running;
    running += v;
    return { start, end: running };
  });
  const rawMax = Math.max(1, running, ...bars.map((b) => Math.max(b.start, b.end)));
  const { max: maxVal, step } = niceAxisMax(rawMax);
  const stepX = innerW / Math.max(1, labels.length);
  const barW = Math.min(stepX * 0.55, 70);
  const yOf = (v) => padding.top + innerH - (v / maxVal) * innerH;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="rp-chart-svg" preserveAspectRatio="xMidYMid meet">
      <CartesianGrid width={width} height={height} padding={padding} maxVal={maxVal} step={step} />
      {labels.map((label, i) => {
        const lx = padding.left + stepX * i + stepX / 2;
        const ly = height - (isDense ? 26 : 10);
        return (
          <text
            key={label}
            x={lx}
            y={ly}
            textAnchor={isDense ? "end" : "middle"}
            className="rp-chart-axis-label"
            transform={isDense ? `rotate(-35 ${lx} ${ly})` : undefined}
          >
            {label}
          </text>
        );
      })}
      {bars.map((b, i) => {
        const x = padding.left + stepX * i + (stepX - barW) / 2;
        const y = yOf(Math.max(b.start, b.end));
        const h = Math.abs(yOf(b.start) - yOf(b.end));
        return (
          <rect key={i} x={x} y={y} width={barW} height={Math.max(h, 2)} fill={CHART_COLORS[i % CHART_COLORS.length]} rx="2" />
        );
      })}
    </svg>
  );
};

/* ───────────────────────── dispatcher ───────────────────────── */

const TREND_TYPES = ["column", "line", "area", "stacked_area"];
const TOTALS_TYPES = ["pie", "donut", "funnel", "waterfall"];

const ReportChart = ({ chartType, trend, totals }) => {
  const type = TREND_TYPES.includes(chartType) || TOTALS_TYPES.includes(chartType) ? chartType : "column";
  const hasTrend = trend && trend.labels && trend.labels.length > 0 && trend.series && trend.series.length > 0;
  const hasTotals = totals && totals.labels && totals.labels.length > 0;

  if (TREND_TYPES.includes(type)) {
    if (!hasTrend) return <div className="cv-section-empty">No Data</div>;
    return (
      <div className="rp-chart-wrap">
        <TrendChart labels={trend.labels} series={trend.series} mode={type} />
        <div className="rp-chart-legend">
          {trend.series.map((s, si) => (
            <span key={s.name} className="rp-chart-legend-item">
              <i style={{ background: CHART_COLORS[si % CHART_COLORS.length] }} />
              {s.name}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (!hasTotals) return <div className="cv-section-empty">No Data</div>;

  if (type === "pie" || type === "donut") {
    return (
      <div className="rp-chart-wrap">
        <PieChart labels={totals.labels} values={totals.values} donut={type === "donut"} />
      </div>
    );
  }

  if (type === "funnel") {
    return (
      <div className="rp-chart-wrap">
        <FunnelChart labels={totals.labels} values={totals.values} />
      </div>
    );
  }

  return (
    <div className="rp-chart-wrap">
      <WaterfallChart labels={totals.labels} values={totals.values} />
    </div>
  );
};

/* ───────────────────────── report view ───────────────────────── */

const ReportView = ({ report, onBack, onEdit }) => {
  const { canManage } = usePermissions();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    if (!report?.id) return;
    setLoading(true);
    setError(null);
    runReport(report.id)
      .then((res) => setResult(res.data))
      .catch(() => setError("Failed to run report"))
      .finally(() => setLoading(false));
  }, [report?.id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!report) return null;

  const columns = LIST_COLUMNS[report.entity_type] || [];

  return (
    <div className="cv-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>All Reports</button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{report.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{report.name}</h2>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn-outline" onClick={load}>Run</button>
          {canManage && (
            <button className="btn-primary" onClick={onEdit}>Edit</button>
          )}
        </div>
      </div>

      <div className="cv-card">
        <div className="cv-grid">
          <div className="cv-field">
            <span className="cv-label">Entity Type</span>
            <span className="cv-value">{report.entity_type}</span>
          </div>
          <div className="cv-field">
            <span className="cv-label">Report Type</span>
            <span className="cv-value">{report.report_type}</span>
          </div>

          <div className="cv-field">
            <span className="cv-label">Date Range</span>
            <span className="cv-value">{(report.date_range || "").replaceAll("_", " ") || "--"}</span>
          </div>
          <div className="cv-field">
            <span className="cv-label">Result Count</span>
            <span className="cv-value">{result ? result.count : "--"}</span>
          </div>

          <div className="cv-field cv-field-full">
            <span className="cv-label">Description</span>
            <span className="cv-value cv-muted">{report.description || "None"}</span>
          </div>
        </div>
      </div>

      <div className="cv-section">
        <div className="cv-section-head">
          <h3>Report</h3>
        </div>

        {loading ? (
          <div className="cv-loading">
            <span className="cv-spinner" />
            <span>Running report...</span>
          </div>
        ) : error ? (
          <div className="cv-section-empty">{error}</div>
        ) : !result || result.count === 0 ? (
          <div className="cv-section-empty">No Data</div>
        ) : result.report_type === "Grid" ? (
          <>
            <div className="rp-grid-table-wrap">
              <table className="rp-grid-table">
                <thead>
                  <tr>
                    <th>Group</th>
                    {result.columns.map((c) => <th key={c}>{c}</th>)}
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.group}>
                      <td className="rp-group-cell">{row.group}</td>
                      {result.columns.map((c) => <td key={c}>{row[c]}</td>)}
                      <td className="rp-total-cell">{row.total}</td>
                    </tr>
                  ))}
                  <tr className="rp-totals-row">
                    <td>Total</td>
                    {result.columns.map((c) => <td key={c}>{result.totals[c]}</td>)}
                    <td>{result.totals.total}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ReportChart chartType={report.chart_type} trend={result.chart} totals={result.chart_totals} />
          </>
        ) : (
          <>
            <div className="rp-list-table-wrap">
              <table className="rp-grid-table">
                <thead>
                  <tr>
                    {columns.map((c) => <th key={c.key}>{c.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.id}>
                      {columns.map((c) => (
                        <td key={c.key}>
                          {c.key.includes("_at") || c.key.includes("date")
                            ? formatDateTime(row[c.key])
                            : (row[c.key] ?? "--")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ReportChart chartType={report.chart_type} trend={result.chart} totals={result.chart_totals} />
          </>
        )}
      </div>
    </div>
  );
};

export default ReportView;