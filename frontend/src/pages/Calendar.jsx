import { useState, useEffect, useRef } from "react";
import "../styles/calendar.css";
import { getCalendarEvents } from "../api/calendar";

/* ─────────────────────────────────────────
   CONFIG — must match .cal-hour-cell height in your CSS
───────────────────────────────────────── */
const HOUR_HEIGHT_PX = 56;
const TOTAL_HEIGHT   = HOUR_HEIGHT_PX * 24; // 1344px

/* ─────────────────────────────────────────
   Priority Theme Palette Styles Configuration mapping tokens
───────────────────────────────────────── */
const PRIORITY_STYLE = {
  high:   { color: "#ef4444", bg: "rgba(239,68,68,0.15)" },
  medium: { color: "#f59e0b", bg: "rgba(245,158,11,0.15)" },
  low:    { color: "#10b981", bg: "rgba(16,185,129,0.15)" },
};

/* ─────────────────────────────────────────
   Calendar Helpers & Locales
───────────────────────────────────────── */
const DAY_NAMES   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2,"0") + ":00");

const startOfWeek = (date) => {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0,0,0,0);
  return d;
};

const addDays  = (date, n) => { const d = new Date(date); d.setDate(d.getDate()+n); return d; };

const isSameDay = (a, b) =>
  a && b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth()    === b.getMonth()    &&
  a.getDate()     === b.getDate();

/** Convert hours + minutes → absolute px from top of grid */
const timeToPx = (h, m) => ((h * 60 + m) / (24 * 60)) * TOTAL_HEIGHT;

/* ─────────────────────────────────────────
   useNow — live clock, re-renders every minute
───────────────────────────────────────── */
const useNow = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const msToNextMin = (60 - new Date().getSeconds()) * 1000;
    const t = setTimeout(() => {
      tick();
      const iv = setInterval(tick, 60_000);
      return () => clearInterval(iv);
    }, msToNextMin);
    return () => clearTimeout(t);
  }, []);
  return now;
};

/* ─────────────────────────────────────────
   EventChip (all-day strip component)
───────────────────────────────────────── */
const EventChip = ({ ev }) => (
  <div
    className="cal-chip"
    style={{ background: ev.bg, borderLeft: `3px solid ${ev.color}` }}
    title={ev.title}
  >
    <span className="cal-chip-icon">{ev.type === "task" ? "✓" : "📅"}</span>
    <span className="cal-chip-title">{ev.title}</span>
  </div>
);

/* ─────────────────────────────────────────
   WEEK VIEW COMPONENT MODULE
───────────────────────────────────────── */
const WeekView = ({ weekStart, events, now }) => {
  const days      = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const scrollRef = useRef();

  /* Scroll so current time is ~200px from top on mount */
  useEffect(() => {
    if (scrollRef.current) {
      const px = timeToPx(now.getHours(), now.getMinutes());
      scrollRef.current.scrollTop = Math.max(0, px - 200);
    }
  }, [now]);

  const nowLinePx = timeToPx(now.getHours(), now.getMinutes());
  const nowLabel  = now.toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", hour12: false });

  return (
    <div className="cal-week-wrap">

      {/* Grid Headers Row */}
      <div className="cal-week-header">
        <div className="cal-gutter" />
        {days.map((d, i) => {
          const isToday = isSameDay(d, now);
          return (
            <div key={i} className={"cal-week-col-head" + (isToday ? " cal-today-head" : "")}>
              <span className="cal-head-day">{DAY_NAMES[d.getDay()]}</span>
              <span className={"cal-head-date" + (isToday ? " cal-today-circle" : "")}>{d.getDate()}</span>
            </div>
          );
        })}
      </div>

      {/* All-day Multi Tasks Row */}
      <div className="cal-allday-row">
        <div className="cal-gutter cal-gutter-sm">all-day</div>
        {days.map((d, i) => {
          const dayEvs = events.filter((e) => e.all_day && isSameDay(e.startDate, d));
          return (
            <div key={i} className="cal-allday-cell">
              {dayEvs.map((e) => <EventChip key={e.id} ev={e} />)}
            </div>
          );
        })}
      </div>

      {/* Scrollable time grid framework map scene */}
      <div className="cal-week-grid" ref={scrollRef}>

        {/* Hour labels sidebar gutter column */}
        <div className="cal-hours-col">
          {HOURS.map((h) => (
            <div key={h} className="cal-hour-label" style={{ height: HOUR_HEIGHT_PX }}>{h}</div>
          ))}
        </div>

        {/* Day columns blocks track loop layers */}
        {days.map((d, di) => {
          const isToday   = isSameDay(d, now);
          const dayEvents = events.filter((e) => !e.all_day && isSameDay(e.startDate, d));

          return (
            <div
              key={di}
              className={"cal-day-col" + (isToday ? " cal-today-col" : "")}
              style={{ position: "relative", height: TOTAL_HEIGHT }}
            >
              {/* Hour horizontal separator cell lines */}
              {HOURS.map((h) => (
                <div key={h} className="cal-hour-cell" style={{ height: HOUR_HEIGHT_PX }} />
              ))}

              {/* Red tracker line component layer node overlay */}
              {isToday && (
                <div
                  className="cal-now-line"
                  style={{ position: "absolute", top: nowLinePx, left: 0, right: 0, zIndex: 10 }}
                >
                  <span className="cal-now-dot" />
                  <span className="cal-now-time">{nowLabel}</span>
                </div>
              )}

              {/* Meeting blocks card segments loop lists inside columns */}
              {dayEvents.map((ev) => {
                const topPx = timeToPx(ev.startDate.getHours(), ev.startDate.getMinutes());
                const endH  = ev.endDate ? ev.endDate.getHours()   : ev.startDate.getHours() + 1;
                const endM  = ev.endDate ? ev.endDate.getMinutes() : 0;
                const hPx   = Math.max(timeToPx(endH, endM) - topPx, HOUR_HEIGHT_PX * 0.5);

                return (
                  <div
                    key={ev.id}
                    className="cal-event-block"
                    style={{
                      position:     "absolute",
                      top:          topPx,
                      height:       hPx,
                      left:         4,
                      right:        4,
                      background:   ev.bg,
                      borderLeft:   `3px solid ${ev.color}`,
                      borderRadius: 6,
                      padding:      "4px 8px",
                      overflow:     "hidden",
                      boxSizing:    "border-box",
                      cursor:       "pointer",
                    }}
                    title={ev.title}
                  >
                    <div className="cal-event-title" style={{ fontSize: "12.5px", fontWeight: "700", color: "#1a2035" }}>
                      {ev.type === "meeting" ? "📅 " : "📞 "}{ev.title}
                    </div>
                    {ev.subtitle && <div className="cal-event-subtitle" style={{ fontSize: "11px", color: "#8a94a6", marginTop: "2px" }}>{ev.subtitle}</div>}
                    {ev.platform && <div className="cal-event-platform" style={{ fontSize: "11px", fontWeight: "600", color: ev.color, marginTop: "2px" }}>{ev.platform}</div>}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   MONTH VIEW COMPONENT MODULE
───────────────────────────────────────── */
const MonthView = ({ year, month, events, now }) => {
  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month + 1, 0);
  const sd       = new Date(firstDay);
  sd.setDate(sd.getDate() - firstDay.getDay());

  const weeks = [];
  let cur = new Date(sd);
  while (cur <= lastDay || weeks.length < 6) {
    const week = [];
    for (let i = 0; i < 7; i++) { week.push(new Date(cur)); cur.setDate(cur.getDate()+1); }
    weeks.push(week);
    if (weeks.length >= 6) break;
  }

  return (
    <div className="cal-month-wrap">
      <div className="cal-month-header">
        {DAY_NAMES.map((d) => <div key={d} className="cal-month-head-cell">{d}</div>)}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="cal-month-week">
          {week.map((d, di) => {
            const inMonth = d.getMonth() === month;
            const isToday = isSameDay(d, now);
            const dayEvs  = events.filter((e) => isSameDay(e.startDate, d));
            return (
              <div key={di} className={"cal-month-cell"+(inMonth?"":" cal-month-cell-out")+(isToday?" cal-month-cell-today":"")}>
                <span className={"cal-month-date"+(isToday?" cal-today-circle":"")}>{d.getDate()}</span>
                <div className="cal-month-events">
                  {dayEvs.slice(0,3).map((e) => <EventChip key={e.id} ev={e} />)}
                  {dayEvs.length > 3 && <span className="cal-more-chip">+{dayEvs.length-3} more</span>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ─────────────────────────────────────────
   TIMELINE VIEW COMPONENT MODULE
───────────────────────────────────────── */
const TimelineView = ({ weekStart, events, now }) => {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  return (
    <div className="cal-timeline-wrap">
      <div className="cal-timeline-header">
        <div className="cal-tl-label-col">Event Name</div>
        {days.map((d, i) => {
          const isToday = isSameDay(d, now);
          return (
            <div key={i} className={"cal-tl-day-head"+(isToday?" cal-today-head":"")}>
              <span>{DAY_NAMES[d.getDay()]}</span>
              <span className={"cal-tl-date"+(isToday?" cal-today-circle":"")}>{d.getDate()}</span>
            </div>
          );
        })}
      </div>
      {events.map((ev) => (
        <div key={ev.id} className="cal-tl-row">
          <div className="cal-tl-label-col">
            <span className="cal-tl-dot" style={{ background: ev.color }} />
            <span className="cal-tl-type">{ev.type === "meeting" ? "📅" : ev.type === "call" ? "📞" : "✓"}</span>
            <span className="cal-tl-title">{ev.title}</span>
          </div>
          {days.map((d, i) => (
            <div key={i} className={"cal-tl-cell"+(isSameDay(d,now)?" cal-tl-today":"")}>
              {isSameDay(ev.startDate, d) && (
                <div className="cal-tl-block" style={{ background:ev.bg, borderLeft:`3px solid ${ev.color}` }}>
                  {ev.title}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
      {events.length === 0 && <div className="cal-tl-empty">No events scheduled this week</div>}
    </div>
  );
};

/* ─────────────────────────────────────────
   MAIN PAGE ARCHITECTURE VIEW MODULE
───────────────────────────────────────── */
const CalendarPage = () => {
  const now                   = useNow();
  const [view, setView]       = useState("Week");
  const [current, setCurrent] = useState(new Date());
  const [events, setEvents]   = useState([]);
  const [loading, setLoading] = useState(true);

  const weekStart = startOfWeek(current);

  useEffect(() => {
    fetchCalendarStream();
  }, []);

  const fetchCalendarStream = async () => {
    try {
      setLoading(true);
      const res = await getCalendarEvents();
      const data = Array.isArray(res) ? res : res?.data ?? [];

      // Unified layout transformer normalizing fields from combined meetings + tasks arrays
      const transformedEvents = data.map((ev) => {
        const start = new Date(ev.start);
        
        // 1. If it's a meeting module row context
        if (ev.type === "meeting") {
          return {
            id: ev.id,
            title: ev.title,
            subtitle: ev.client_name || "Account Sync",
            platform: ev.platform || "Google Meet",
            type: "meeting",
            all_day: false,
            startDate: start,
            endDate: new Date(start.getTime() + 60 * 60 * 1000), // Default 1 hour slot blocks safely
            color: "#3b82f6",
            bg: "rgba(59, 130, 246, 0.15)",
          };
        }

        // 2. If it's a call module row context
        if (ev.type === "call") {
          return {
            id: ev.id,
            title: ev.title,
            type: "call",
            all_day: false,
            startDate: start,
            endDate: ev.end ? new Date(ev.end) : new Date(start.getTime() + 30 * 60 * 1000),
            color: "#f97316",
            bg: "rgba(249, 115, 22, 0.15)",
          };
        }

        // 3. Fallback: Treat as a Task entry module mapping priority style color hex codes
        const priorityKey = String(ev.priority || "low").toLowerCase();
        const theme = PRIORITY_STYLE[priorityKey] || PRIORITY_STYLE.low;

        return {
          id: ev.id,
          title: ev.title,
          type: "task",
          all_day: true,
          startDate: start,
          endDate: null,
          ...theme,
        };
      });

      setEvents(transformedEvents);
    } catch (err) {
      console.error("Calendar operational stream fetch crash:", err);
    } finally {
      setLoading(false);
    }
  };

  const goToday = () => setCurrent(new Date());
  const goPrev  = () => {
    const d = new Date(current);
    view === "Month" ? d.setMonth(d.getMonth()-1) : d.setDate(d.getDate()-7);
    setCurrent(d);
  };
  const goNext  = () => {
    const d = new Date(current);
    view === "Month" ? d.setMonth(d.getMonth()+1) : d.setDate(d.getDate()+7);
    setCurrent(d);
  };

  const title = view === "Month"
    ? `${MONTH_NAMES[current.getMonth()]} ${current.getFullYear()}`
    : `${MONTH_NAMES[weekStart.getMonth()]} ${weekStart.getFullYear()}`;

  return (
    <div className="cal-page">

      {/* Top action layout bar */}
      <div className="cal-topbar">
        <div className="cal-topbar-left">
          <button className="cal-nav-btn" onClick={goPrev}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button className="cal-nav-btn" onClick={goNext}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button className="cal-today-btn" onClick={goToday}>Today</button>
          <h2 className="cal-title">{title}</h2>
        </div>
        <div className="cal-topbar-right">
          {["Month","Week","Timeline"].map((v) => (
            <button key={v} className={"cal-view-btn"+(view===v?" cal-view-btn-active":"")} onClick={() => setView(v)}>{v}</button>
          ))}
        </div>
      </div>

      {/* Legend Block Tokens Indicator */}
      <div className="cal-legend">
        {[
          { label:"Meetings",             color:"#3b82f6" },
          { label:"High priority task",   color:"#ef4444" },
          { label:"Medium priority task", color:"#f59e0b" },
          { label:"Low priority task",    color:"#10b981" },
        ].map(({ label, color }) => (
          <span key={label} className="cal-legend-item">
            <span className="cal-legend-dot" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>

      {/* Render Main Content Scene */}
      <div className="cal-body">
        {loading ? (
          <div className="cal-loading"><div className="cal-spinner" />Loading corporate schedule...</div>
        ) : view === "Week" ? (
          <WeekView weekStart={weekStart} events={events} now={now} />
        ) : view === "Month" ? (
          <MonthView year={current.getFullYear()} month={current.getMonth()} events={events} now={now} />
        ) : (
          <TimelineView weekStart={weekStart} events={events} now={now} />
        )}
      </div>
    </div>
  );
};

export default CalendarPage;