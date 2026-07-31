import React, { useState, useEffect } from "react";
import axios from "axios";
import AddHolidayModal from "../components/holidays/AddHolidayModal";
import { getCurrentUser } from "../api/employees";
import { Search, Plus, Check } from "lucide-react";
import "../styles/calendar.css";
import "../styles/holidays.css";

/* ─────────────────────────────────────────
   CONFIG & NORMALIZERS
───────────────────────────────────────── */
const ADMIN_ROLES = ["admin", "hr", "superadmin"];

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
    color:     "#c0392b",
    bg:        "rgba(192, 57, 43, 0.1)",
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

  // Who's logged in — determines whether Add/Mark-Default buttons show at all.
  const [currentUser, setCurrentUser] = useState(null);
  const [userLoading, setUserLoading] = useState(true);

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await getCurrentUser();
        setCurrentUser(res.data?.user || res.data);
      } catch (err) {
        console.error("Failed to fetch current user:", err);
      } finally {
        setUserLoading(false);
      }
    };
    fetchMe();
  }, []);

  const isAdmin = currentUser && ADMIN_ROLES.includes(String(currentUser.role).toLowerCase());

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
    <div className="holiday-page-wrap">

      {isModalOpen && isAdmin && (
        <AddHolidayModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => { setIsModalOpen(false); fetchHolidays(); }}
        />
      )}

      {/* Page Header */}
      <div className="page-header">
        <h2>Holiday</h2>
        <span>Home • Holiday</span>
      </div>

      {/* Search Bar Row */}
      <div className="search-bar-row">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Start typing to search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="action-row">
        <div className="action-left">
          {isAdmin ? (
            <>
              <button className="btn-add" onClick={() => setIsModalOpen(true)}>
                <Plus size={16} /> Add Holiday
              </button>
              <button className="btn-outline">
                <Check size={16} /> Mark Default Holidays
              </button>
            </>
          ) : (
            !userLoading && <span className="view-only-note">View only</span>
          )}
        </div>
      </div>

      {/* The Custom Calendar Card */}
      <div className="cal-page calendar-card">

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