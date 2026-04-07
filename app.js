const { useEffect, useMemo, useRef, useState } = React;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function dateKeyLocal(d) {
  // Stable local-date key: YYYY-MM-DD
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseDateKey(key) {
  // key: YYYY-MM-DD => local Date
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function clampToStartOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d, days) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

function startOfWeek(d, weekStartsOn = 0) {
  const x = clampToStartOfDay(d);
  const day = x.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  return addDays(x, -diff);
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function inInclusiveRange(d, start, end) {
  if (!start || !end) return false;
  const t = clampToStartOfDay(d).getTime();
  const s = clampToStartOfDay(start).getTime();
  const e = clampToStartOfDay(end).getTime();
  return t >= Math.min(s, e) && t <= Math.max(s, e);
}

function loadNotes() {
  try {
    const raw = localStorage.getItem("calendarNotes.v2");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

function saveNotes(notes) {
  localStorage.setItem("calendarNotes.v2", JSON.stringify(notes));
}

function App() {
  return (
    <div className="app">
      <Calendar />
    </div>
  );
}

function Calendar() {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState("month"); // month | week

  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [hovered, setHovered] = useState(null);

  const [notes, setNotes] = useState(() => loadNotes());
  const [selectedKey, setSelectedKey] = useState(null); // YYYY-MM-DD (for editor)

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const heroMonth = currentDate.toLocaleString("default", { month: "long" });

  function goPrev() {
    if (viewMode === "week") {
      setCurrentDate((d) => addDays(d, -7));
    } else {
      setCurrentDate(new Date(year, month - 1, 1));
    }
    setRangeStart(null);
    setRangeEnd(null);
    setHovered(null);
  }

  function goNext() {
    if (viewMode === "week") {
      setCurrentDate((d) => addDays(d, 7));
    } else {
      setCurrentDate(new Date(year, month + 1, 1));
    }
    setRangeStart(null);
    setRangeEnd(null);
    setHovered(null);
  }

  function goToday() {
    setCurrentDate(new Date());
    setRangeStart(null);
    setRangeEnd(null);
    setHovered(null);
  }

  function onDayClick(date) {
    const day = clampToStartOfDay(date);

    if (viewMode === "week") {
      // Week view behaves like "select single day" by default
      setRangeStart(day);
      setRangeEnd(day);
      setHovered(null);
      setSelectedKey(dateKeyLocal(day));
      return;
    }

    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(day);
      setRangeEnd(null);
      setHovered(null);
      return;
    }

    setRangeEnd(day);
    setHovered(null);
  }

  function onDayHover(date) {
    if (rangeStart && !rangeEnd) setHovered(clampToStartOfDay(date));
  }

  const effectiveRange = useMemo(() => {
    if (!rangeStart) return { start: null, end: null };
    if (rangeStart && rangeEnd) return { start: rangeStart, end: rangeEnd };
    if (!hovered) return { start: rangeStart, end: null };
    return { start: rangeStart, end: hovered };
  }, [rangeStart, rangeEnd, hovered]);

  const monthNotes = useMemo(() => {
    // Only notes in current month
    const items = [];
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);
    for (const [key, note] of Object.entries(notes)) {
      if (!note || !note.trim()) continue;
      const d = parseDateKey(key);
      if (d >= monthStart && d <= monthEnd) items.push({ key, note });
    }
    items.sort((a, b) => (a.key < b.key ? -1 : 1));
    return items;
  }, [notes, year, month]);

  function upsertNote(key, text) {
    setNotes((prev) => {
      const next = { ...prev };
      const v = (text ?? "").trimEnd();
      if (!v.trim()) {
        delete next[key];
      } else {
        next[key] = v;
      }
      return next;
    });
  }

  function deleteNote(key) {
    setNotes((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  return (
    <div className="calendar-wall">
      <div className="hero-section">
        <div className="hero-image">
          <div className="hero-overlay">
            <h2 className="hero-month">{heroMonth}</h2>
            <p className="hero-year">{year}</p>
            <p className="hero-quote">"Plan your days, achieve your dreams"</p>
          </div>
        </div>
      </div>

      <div className="calendar-layout">
        <div className="calendar-main">
          <CalendarHeader
            currentDate={currentDate}
            onPrev={goPrev}
            onNext={goNext}
            onToday={goToday}
            viewMode={viewMode}
            setViewMode={(m) => {
              setViewMode(m);
              setRangeStart(null);
              setRangeEnd(null);
              setHovered(null);
              if (m === "week") {
                setCurrentDate((d) => clampToStartOfDay(d));
              }
            }}
          />

          <CalendarGrid
            currentDate={currentDate}
            viewMode={viewMode}
            selectedRange={effectiveRange}
            onDateClick={onDayClick}
            onDateHover={onDayHover}
            notes={notes}
            onNoteClick={(date) => setSelectedKey(dateKeyLocal(date))}
          />
        </div>

        <NotesPanel
          notes={notes}
          selectedRange={effectiveRange}
          currentDate={currentDate}
          selectedKey={selectedKey}
          setSelectedKey={setSelectedKey}
          onUpsert={upsertNote}
          onDelete={deleteNote}
          monthNotes={monthNotes}
        />
      </div>
    </div>
  );
}

function CalendarHeader({ currentDate, onPrev, onNext, onToday, viewMode, setViewMode }) {
  const monthNames = useMemo(
    () => [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    []
  );

  return (
    <div className="calendar-header">
      <div className="header-left">
        <button className="btn btn-primary" onClick={onToday} type="button">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          Today
        </button>
      </div>

      <div className="header-center">
        <button className="btn btn-icon" onClick={onPrev} type="button" aria-label="Previous">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
        <div className="month-title">
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </div>
        <button className="btn btn-icon" onClick={onNext} type="button" aria-label="Next">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      </div>

      <div className="header-right">
        <div className="view-toggle" role="tablist" aria-label="View">
          <button
            className={`view-btn ${viewMode === "month" ? "active" : ""}`}
            onClick={() => setViewMode("month")}
            type="button"
            role="tab"
            aria-selected={viewMode === "month"}
          >
            Month
          </button>
          <button
            className={`view-btn ${viewMode === "week" ? "active" : ""}`}
            onClick={() => setViewMode("week")}
            type="button"
            role="tab"
            aria-selected={viewMode === "week"}
          >
            Week
          </button>
        </div>
      </div>
    </div>
  );
}

function CalendarGrid({ currentDate, viewMode, selectedRange, onDateClick, onDateHover, notes, onNoteClick }) {
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const days = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();

    if (viewMode === "week") {
      const start = startOfWeek(currentDate, 0);
      return Array.from({ length: 7 }, (_, i) => ({
        date: addDays(start, i),
        isCurrentMonth: true,
      }));
    }

    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstDay = new Date(y, m, 1).getDay();

    const calendarDays = [];
    // previous month fill
    for (let i = firstDay - 1; i >= 0; i--) {
      const date = new Date(y, m, -i);
      calendarDays.push({ date, isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      calendarDays.push({ date: new Date(y, m, i), isCurrentMonth: true });
    }
    const remainingCells = 42 - calendarDays.length;
    for (let i = 1; i <= remainingCells; i++) {
      calendarDays.push({ date: new Date(y, m + 1, i), isCurrentMonth: false });
    }
    return calendarDays;
  }, [currentDate, viewMode]);

  const today = useMemo(() => clampToStartOfDay(new Date()), []);

  function hasNote(date) {
    const key = dateKeyLocal(date);
    return Boolean(notes[key] && notes[key].trim());
  }

  function rangeClass(date) {
    const start = selectedRange?.start;
    const end = selectedRange?.end;
    if (!start) return "";

    const isStart = start && isSameDay(date, start);
    const isEnd = end && isSameDay(date, end);
    const inRange = end ? inInclusiveRange(date, start, end) : false;

    if (isStart && isEnd) return "range-start range-end";
    if (isStart) return "range-start";
    if (isEnd) return "range-end";
    if (inRange) return "in-range";
    return "";
  }

  return (
    <div className="calendar-grid-container">
      <div className="weekdays">
        {weekdays.map((d) => (
          <div key={d} className="weekday">
            {d}
          </div>
        ))}
      </div>

      <div className="calendar-days">
        {days.map(({ date, isCurrentMonth }, idx) => (
          <div
            key={`${dateKeyLocal(date)}-${idx}`}
            className={[
              "calendar-day",
              !isCurrentMonth ? "other-month" : "",
              isSameDay(date, today) ? "today" : "",
              rangeClass(date),
            ].join(" ")}
            onClick={() => onDateClick(date)}
            onMouseEnter={() => onDateHover(date)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onDateClick(date);
              }
            }}
            aria-label={`Day ${date.toDateString()}`}
          >
            <div className="day-content">
              <span className="day-number">{date.getDate()}</span>
              {hasNote(date) && (
                <button
                  className="note-indicator"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNoteClick(date);
                  }}
                  type="button"
                  title="Open note"
                  aria-label="Open note"
                >
                  📝
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotesPanel({
  notes,
  selectedRange,
  currentDate,
  selectedKey,
  setSelectedKey,
  onUpsert,
  onDelete,
  monthNotes,
}) {
  const [activeTab, setActiveTab] = useState("range"); // range | month | add
  const [draft, setDraft] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    if (activeTab === "add") {
      // keep draft in sync with selected day note
      if (selectedKey) setDraft(notes[selectedKey] ?? "");
    }
  }, [activeTab, selectedKey, notes]);

  function openEditorFor(key) {
    setActiveTab("add");
    setSelectedKey(key);
    setDraft(notes[key] ?? "");
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  const rangeNotes = useMemo(() => {
    if (!selectedRange?.start || !selectedRange?.end) return [];
    const s = clampToStartOfDay(selectedRange.start);
    const e = clampToStartOfDay(selectedRange.end);
    const start = s.getTime() <= e.getTime() ? s : e;
    const end = s.getTime() <= e.getTime() ? e : s;
    const out = [];
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
      const key = dateKeyLocal(d);
      const note = notes[key];
      if (note && note.trim()) out.push({ key, note });
    }
    return out;
  }, [notes, selectedRange]);

  return (
    <aside className="notes-panel">
      <div className="notes-header">
        <h3>📝 Notes & Memos</h3>
        <div className="notes-tabs">
          <button
            className={`tab-btn ${activeTab === "range" ? "active" : ""}`}
            onClick={() => setActiveTab("range")}
            type="button"
          >
            Selected Range
          </button>
          <button
            className={`tab-btn ${activeTab === "month" ? "active" : ""}`}
            onClick={() => setActiveTab("month")}
            type="button"
          >
            This Month
          </button>
          <button
            className={`tab-btn ${activeTab === "add" ? "active" : ""}`}
            onClick={() => setActiveTab("add")}
            type="button"
          >
            + Add / Edit
          </button>
        </div>
      </div>

      <div className="notes-content">
        {activeTab === "range" && (
          <div>
            {selectedRange?.start && selectedRange?.end ? (
              <>
                <div className="range-info">
                  <span className="range-label">
                    📅 {dateKeyLocal(selectedRange.start)} → {dateKeyLocal(selectedRange.end)}
                  </span>
                </div>
                {rangeNotes.length ? (
                  <div className="notes-list">
                    {rangeNotes.map((n) => (
                      <div key={n.key} className="note-item" onClick={() => openEditorFor(n.key)} role="button" tabIndex={0}>
                        <div className="note-date">{n.key}</div>
                        <div className="note-text">{n.note}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>No notes for selected date range</p>
                    <p className="empty-hint">Open “Add / Edit” to write one.</p>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <p>Select a date range to see notes</p>
                <p className="empty-hint">Click a start date, then an end date.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "month" && (
          <div>
            {monthNotes.length ? (
              <div className="notes-list">
                {monthNotes.map((n) => (
                  <div key={n.key} className="note-item" onClick={() => openEditorFor(n.key)} role="button" tabIndex={0}>
                    <div className="note-date">
                      {currentDate.toLocaleString("default", { month: "long" })} — {n.key}
                    </div>
                    <div className="note-text">{n.note}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No notes for this month</p>
                <p className="empty-hint">Add notes to any day.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "add" && (
          <div>
            <div className="field">
              <label htmlFor="dateInput">Select Date</label>
              <input
                id="dateInput"
                className="input"
                type="date"
                value={selectedKey ?? ""}
                onChange={(e) => setSelectedKey(e.target.value || null)}
              />
            </div>

            <div style={{ height: 12 }}></div>

            <div className="field">
              <label htmlFor="noteText">Note</label>
              <textarea
                id="noteText"
                ref={textareaRef}
                className="textarea"
                placeholder="Write your note…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            </div>

            <div className="note-actions">
              <button
                className="btn btn-primary"
                type="button"
                disabled={!selectedKey}
                onClick={() => {
                  if (!selectedKey) return;
                  onUpsert(selectedKey, draft);
                }}
              >
                Save
              </button>
              <button
                className="btn btn-muted"
                type="button"
                disabled={!selectedKey}
                onClick={() => {
                  if (!selectedKey) return;
                  setDraft(notes[selectedKey] ?? "");
                }}
              >
                Reset
              </button>
              <button
                className="btn btn-danger"
                type="button"
                disabled={!selectedKey || !notes[selectedKey]}
                onClick={() => {
                  if (!selectedKey) return;
                  onDelete(selectedKey);
                  setDraft("");
                }}
              >
                Delete
              </button>
            </div>

            {selectedKey && notes[selectedKey] && notes[selectedKey].trim() && (
              <div className="existing-note">
                <strong>Existing note:</strong>
                <p className="note-text">{notes[selectedKey]}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="notes-footer">
        <div className="legend">
          <div className="legend-item">
            <div className="legend-color range-start-legend"></div>
            <span>Start</span>
          </div>
          <div className="legend-item">
            <div className="legend-color range-end-legend"></div>
            <span>End</span>
          </div>
          <div className="legend-item">
            <div className="legend-color range-legend"></div>
            <span>Range</span>
          </div>
          <div className="legend-item">
            <div className="legend-color today-legend"></div>
            <span>Today</span>
          </div>
          <div className="legend-item">
            <span>📝</span>
            <span>Has note</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);

