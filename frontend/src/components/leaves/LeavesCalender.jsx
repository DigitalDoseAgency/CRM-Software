import React, { useState, useEffect, useRef } from "react";
import "../../styles/calendar.css";
// 1. Import your leaves API and the Modal!
import { getLeaves } from "../../api/leaves"; 
import LeaveDetailsModal from "./LeaveDetailsModal"; 

/* ─────────────────────────────────────────
   CONFIG & HELPERS
───────────────────────────────────────── */
const HOUR_HEIGHT_PX = 56;
const TOTAL_HEIGHT   = HOUR_HEIGHT_PX * 24;

// 2. NORMALIZER: Converts your backend Leave data to Calendar Event format
const leaveToEvent = (leave) => {
  // Parse date safely (assuming your backend sends YYYY-MM-DD or DD-MM-YYYY)
  let parsedDate = new Date(leave.date);
  if (leave.date && leave.date.includes('-')) {
    const parts = leave.date.split('-');
    if (parts[0].length === 2) {
       parsedDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
    }
  }

  // Set colors based on Leave Status
  let bg = "rgba(59,130,246,0.18)"; let color = "#3b82f6"; // Default Blue
  if (leave.status === 'Approved') { bg = "rgba(34,197,94,0.18)"; color = "#22c55e"; }
  if (leave.status === 'Declined') { bg = "rgba(239,68,68,0.18)"; color = "#ef4444"; }
  if (leave.status === 'Pending')  { bg = "rgba(245,158,11,0.18)"; color = "#f59e0b"; }

  return {
    id: `leave-${leave.id}`,
    title: `${leave.name} - ${leave.type}`,
    type: "leave",
    all_day: true, // Leaves are typically all-day blocks
    startDate: parsedDate,
    endDate: null,
    color: color,
    bg: bg,
    rawLeaveData: leave // 🌟 We keep the original data here to pass to the Modal!
  };
};

const DAY_NAMES   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2,"0") + ":00");

const startOfWeek = (date) => { const d = new Date(date); d.setDate(d.getDate() - d.getDay()); d.setHours(0,0,0,0); return d; };
const addDays  = (date, n) => { const d = new Date(date); d.setDate(d.getDate()+n); return d; };
const isSameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const timeToPx = (h, m) => ((h * 60 + m) / (24 * 60)) * TOTAL_HEIGHT;

const useNow = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const msToNextMin = (60 - new Date().getSeconds()) * 1000;
    const t = setTimeout(() => { tick(); const iv = setInterval(tick, 60_000); return () => clearInterval(iv); }, msToNextMin);
    return () => clearTimeout(t);
  }, []);
  return now;
};

/* ─────────────────────────────────────────
   EVENT CHIP (Added onClick for Modal!)
───────────────────────────────────────── */
const EventChip = ({ ev, onClick }) => (
  <div
    className="cal-chip"
    style={{ background: ev.bg, borderLeft: `3px solid ${ev.color}`, cursor: 'pointer' }}
    title={ev.title}
    onClick={(e) => { e.stopPropagation(); onClick(ev.rawLeaveData); }}
  >
    <span className="cal-chip-icon">🌴</span>
    <span className="cal-chip-title">{ev.title}</span>
  </div>
);

/* ─────────────────────────────────────────
   VIEWS (Passing down onEventClick)
───────────────────────────────────────── */
const WeekView = ({ weekStart, events, now, onEventClick }) => {
  const days      = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const scrollRef = useRef();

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
      <div className="cal-week-header">
        <div className="cal-gutter" />
        {days.map((d, i) => (
          <div key={i} className={"cal-week-col-head" + (isSameDay(d, now) ? " cal-today-head" : "")}>
            <span className="cal-head-day">{DAY_NAMES[d.getDay()]}</span>
            <span className={"cal-head-date" + (isSameDay(d, now) ? " cal-today-circle" : "")}>{d.getDate()}</span>
          </div>
        ))}
      </div>

      <div className="cal-allday-row">
        <div className="cal-gutter cal-gutter-sm">all-day</div>
        {days.map((d, i) => {
          const dayEvs = events.filter((e) => e.all_day && isSameDay(e.startDate, d));
          return (
            <div key={i} className="cal-allday-cell">
              {dayEvs.map((e) => <EventChip key={e.id} ev={e} onClick={onEventClick} />)}
            </div>
          );
        })}
      </div>

      <div className="cal-week-grid" ref={scrollRef}>
        <div className="cal-hours-col">
          {HOURS.map((h) => <div key={h} className="cal-hour-label" style={{ height: HOUR_HEIGHT_PX }}>{h}</div>)}
        </div>
        {days.map((d, di) => {
          const isToday = isSameDay(d, now);
          return (
            <div key={di} className={"cal-day-col" + (isToday ? " cal-today-col" : "")} style={{ position: "relative", height: TOTAL_HEIGHT }}>
              {HOURS.map((h) => <div key={h} className="cal-hour-cell" style={{ height: HOUR_HEIGHT_PX }} />)}
              {isToday && (
                <div className="cal-now-line" style={{ position: "absolute", top: nowLinePx, left: 0, right: 0, zIndex: 10 }}>
                  <span className="cal-now-dot" /><span className="cal-now-time">{nowLabel}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MonthView = ({ year, month, events, now, onEventClick }) => {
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
            const dayEvs  = events.filter((e) => isSameDay(e.startDate, d));
            return (
              <div key={di} className={"cal-month-cell"+(d.getMonth() === month?"":" cal-month-cell-out")+(isSameDay(d, now)?" cal-month-cell-today":"")}>
                <span className={"cal-month-date"+(isSameDay(d, now)?" cal-today-circle":"")}>{d.getDate()}</span>
                <div className="cal-month-events">
                  {dayEvs.slice(0,3).map((e) => <EventChip key={e.id} ev={e} onClick={onEventClick} />)}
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
   MAIN COMPONENT
───────────────────────────────────────── */
const LeavesCalendar = () => {
  const now                   = useNow();
  const [view, setView]       = useState("Month"); // Leaves make more sense defaulting to Month!
  const [current, setCurrent] = useState(new Date());
  const [events, setEvents]   = useState([]);
  const [loading, setLoading] = useState(true);
  
  // 🌟 MODAL STATE
  const [selectedLeave, setSelectedLeave] = useState(null);

  const weekStart = startOfWeek(current);

  useEffect(() => {
    setLoading(true);
    // 3. Fetch from your LEAVES API instead of generic calendar
    getLeaves()
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [];
        const allLeavesAsEvents = data.map(leaveToEvent); // Convert leaves to calendar blocks
        setEvents(allLeavesAsEvents);
      })
      .catch((err) => console.error("Leaves fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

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
    <div className="cal-page" style={{ padding: 0, minHeight: 'auto' }}>
      
      {/* Topbar */}
      <div className="cal-topbar">
        <div className="cal-topbar-left">
          <button className="cal-nav-btn" onClick={goPrev}>‹</button>
          <button className="cal-nav-btn" onClick={goNext}>›</button>
          <button className="cal-today-btn" onClick={goToday}>Today</button>
          <h2 className="cal-title" style={{ marginLeft: 16 }}>{title}</h2>
        </div>
        <div className="cal-topbar-right">
          {["Month","Week"].map((v) => (
            <button key={v} className={"cal-view-btn"+(view===v?" cal-view-btn-active":"")} onClick={() => setView(v)}>{v}</button>
          ))}
        </div>
      </div>

      {/* Leave Status Legend */}
      <div className="cal-legend">
        {[
          { label:"Approved", color:"#22c55e" },
          { label:"Pending", color:"#f59e0b" },
          { label:"Declined", color:"#ef4444" },
        ].map(({ label, color }) => (
          <span key={label} className="cal-legend-item">
            <span className="cal-legend-dot" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>

      {/* Body */}
      <div className="cal-body">
        {loading ? (
          <div className="cal-loading"><div className="cal-spinner" />Loading calendar...</div>
        ) : view === "Week" ? (
          <WeekView weekStart={weekStart} events={events} now={now} onEventClick={setSelectedLeave} />
        ) : (
          <MonthView year={current.getFullYear()} month={current.getMonth()} events={events} now={now} onEventClick={setSelectedLeave} />
        )}
      </div>

      {/* THE MODAL pops up when selectedLeave is set */}
      {selectedLeave && (
        <LeaveDetailsModal 
          leave={selectedLeave} 
          onClose={() => setSelectedLeave(null)} 
        />
      )}

    </div>
  );
};

export default LeavesCalendar;