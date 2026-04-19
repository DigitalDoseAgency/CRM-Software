import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import AddHolidayModal from "../components/holidays/AddHolidayModal";
import { Search, Plus, Check } from "lucide-react";
import "../styles/calendar.css";
/* ─────────────────────────────────────────
   CONFIG & NORMALIZERS
───────────────────────────────────────── */
const HOUR_HEIGHT_PX = 56;
const TOTAL_HEIGHT   = HOUR_HEIGHT_PX * 24;

// Normalizes Flask Holiday Data into your Custom Event Format
const holidayToEvent = (h) => {
  // Parsing date directly safely
  const d = new Date(h.date);
  // Add timezone offset so it doesn't drift back a day
  d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
  
  return {
    id:        `holiday-${h.id}`,
    title:     h.title || h.name || "Holiday",
    type:      "holiday",
    all_day:   true,  // Holidays are always all-day!
    startDate: d,
    endDate:   null,
    color:     "#4285f4",
    bg:        "rgba(66, 133, 244, 0.15)",
  };
};

/* ─────────────────────────────────────────
   Calendar Helpers (Same as your custom setup!)
───────────────────────────────────────── */
const DAY_NAMES   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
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
  a.getFullYear() === b.getFullYear() &&
  a.getMonth()    === b.getMonth()    &&
  a.getDate()     === b.getDate();

const timeToPx = (h, m) => ((h * 60 + m) / (24 * 60)) * TOTAL_HEIGHT;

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
   EventChip
───────────────────────────────────────── */
const EventChip = ({ ev }) => (
  <div
    className="cal-chip"
    style={{ background: ev.bg, borderLeft: `3px solid ${ev.color}` }}
    title={ev.title}
  >
    <span className="cal-chip-icon">⭐</span>
    <span className="cal-chip-title">{ev.title}</span>
  </div>
);

/* ─────────────────────────────────────────
   MONTH VIEW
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
   WEEK VIEW (Modified to only show all-day row for holidays)
───────────────────────────────────────── */
const WeekView = ({ weekStart, events, now }) => {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  return (
    <div className="cal-week-wrap" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="cal-week-header">
        {days.map((d, i) => {
          const isToday = isSameDay(d, now);
          return (
            <div key={i} className={"cal-week-col-head" + (isToday ? " cal-today-head" : "")} style={{ flex: 1, textAlign: 'center', padding: '10px 0' }}>
              <div className="cal-head-day">{DAY_NAMES[d.getDay()]}</div>
              <div className={"cal-head-date" + (isToday ? " cal-today-circle" : "")} style={{ fontSize: '20px', fontWeight: 'bold' }}>{d.getDate()}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', flex: 1, minHeight: '300px' }}>
        {days.map((d, i) => {
          const dayEvs = events.filter((e) => isSameDay(e.startDate, d));
          return (
            <div key={i} style={{ flex: 1, borderRight: '1px solid #e2e8f0', padding: '10px' }}>
              {dayEvs.map((e) => <EventChip key={e.id} ev={e} />)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────── */
const HolidayPage = () => {
  const now                   = useNow();
  const [view, setView]       = useState("Month");
  const [current, setCurrent] = useState(new Date());
  const [events, setEvents]   = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Custom states for Holiday Page
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const weekStart = startOfWeek(current);

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/holidays', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = Array.isArray(res.data) ? res.data : [];
      
      // Transform DB holidays using the normalizer
      const all = data.map(holidayToEvent);
      setEvents(all);
    } catch (err) {
      console.error("Holiday fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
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

  // Filter events by search term
  const filteredEvents = events.filter(e => e.title.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div style={{ padding: '24px', background: '#f1f5f9', minHeight: '100vh', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      
      <AddHolidayModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => { setIsModalOpen(false); fetchHolidays(); }} 
      />

      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ margin: 0, fontSize: '22px', color: '#1e293b' }}>Holiday</h2>
        <span style={{ fontSize: '13px', color: '#64748b' }}>Home • Holiday</span>
      </div>

      {/* Search Bar Row */}
      <div style={{ background: '#fff', padding: '16px 24px', border: '1px solid #e2e8f0', borderRadius: '8px 8px 0 0', display: 'flex' }}>
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input 
            type="text" 
            placeholder="Start typing to search" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '10px 12px 10px 36px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
          />
        </div>
      </div>

      {/* Action Buttons Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 24px', background: '#f8fafc', borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={() => setIsModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#4285f4', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}>
            <Plus size={16} /> Add Holiday
          </button>
          <button style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', color: '#475569', border: '1px solid #cbd5e1', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}>
            <Check size={16} /> Mark Default Holidays
          </button>
        </div>
      </div>

      {/* The Custom Calendar Card */}
      <div className="cal-page" style={{ background: '#fff', borderRadius: '0 0 8px 8px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        
        {/* Topbar */}
        <div className="cal-topbar">
          <div className="cal-topbar-left">
            <button className="cal-nav-btn" onClick={goPrev}>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <button className="cal-nav-btn" onClick={goNext}>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            </button>
            <button className="cal-today-btn" onClick={goToday}>Today</button>
            <h2 className="cal-title">{title}</h2>
          </div>
          <div className="cal-topbar-right">
            {["Month","Week"].map((v) => (
              <button key={v} className={"cal-view-btn"+(view===v?" cal-view-btn-active":"")} onClick={() => setView(v)}>{v}</button>
            ))}
          </div>
        </div>

        {/* Calendar Grid Body */}
        <div className="cal-body">
          {loading ? (
            <div className="cal-loading"><div className="cal-spinner" />Loading holidays…</div>
          ) : view === "Month" ? (
            <MonthView year={current.getFullYear()} month={current.getMonth()} events={filteredEvents} now={now} />
          ) : (
            <WeekView weekStart={weekStart} events={filteredEvents} now={now} />
          )}
        </div>
      </div>

    </div>
  );
};

export default HolidayPage;