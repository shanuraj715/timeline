"use client";

import {
  addMonths,
  addYears,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isSameYear,
  isToday,
  setMonth,
  setYear,
  startOfMonth,
  startOfWeek,
  subMonths,
  subYears,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/shared/calendar-grid.module.scss";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), "MMM"));

function dayGrid(anchor) {
  const start = startOfWeek(startOfMonth(anchor));
  const end = endOfWeek(endOfMonth(anchor));
  return eachDayOfInterval({ start, end });
}

// Years shown per decade page, centered so the anchor year sits mid-grid
// rather than always leading it off — makes stepping back from "today"
// land somewhere sensible instead of at the very edge of a page.
function yearGrid(anchor) {
  const base = Math.floor(anchor.getFullYear() / 12) * 12;
  return Array.from({ length: 12 }, (_, i) => base + i);
}

// The day/month/year drill-down shared by date-picker.jsx (date-only) and
// date-time-picker.jsx (date+time) — both need the same "jump back
// decades" navigation, just with a different final value shape (a
// yyyy-MM-dd string vs a full Date carrying its own time-of-day). Anchor/
// view are owned by the caller rather than internally, so each caller's own
// popover-open handler resets both to the right starting point the same
// way it already resets everything else on open.
export function CalendarGrid({ anchor, setAnchor, view, setView, selected, onSelectDay }) {
  function selectMonth(monthIndex) {
    setAnchor((a) => setMonth(a, monthIndex));
    setView("days");
  }

  function selectYear(year) {
    setAnchor((a) => setYear(a, year));
    setView("months");
  }

  function stepBack() {
    if (view === "days") setAnchor((a) => subMonths(a, 1));
    else if (view === "months") setAnchor((a) => subYears(a, 1));
    else setAnchor((a) => subYears(a, 12));
  }

  function stepForward() {
    if (view === "days") setAnchor((a) => addMonths(a, 1));
    else if (view === "months") setAnchor((a) => addYears(a, 1));
    else setAnchor((a) => addYears(a, 12));
  }

  const years = view === "years" ? yearGrid(anchor) : null;

  return (
    <>
      <div className={styles.navRow}>
        <button type="button" className={styles.navButton} onClick={stepBack} aria-label="Previous">
          <ChevronLeft size={15} />
        </button>
        <button
          type="button"
          className={styles.viewLabel}
          disabled={view === "years"}
          onClick={() => setView(view === "days" ? "months" : "years")}
        >
          {view === "days" && format(anchor, "MMMM yyyy")}
          {view === "months" && format(anchor, "yyyy")}
          {view === "years" && `${years[0]}–${years[11]}`}
        </button>
        <button type="button" className={styles.navButton} onClick={stepForward} aria-label="Next">
          <ChevronRight size={15} />
        </button>
      </div>

      {view === "days" && (
        <>
          <div className={styles.weekdayRow}>
            {WEEKDAYS.map((w, i) => (
              <span key={i} className={styles.weekday}>
                {w}
              </span>
            ))}
          </div>
          <div className={styles.dayGrid}>
            {dayGrid(anchor).map((day) => (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => onSelectDay(day)}
                className={cn(
                  styles.cell,
                  styles.day,
                  !isSameMonth(day, anchor) && styles.dayOutside,
                  selected && isSameDay(day, selected) && styles.cellSelected,
                  isToday(day) && styles.cellToday
                )}
              >
                {format(day, "d")}
              </button>
            ))}
          </div>
        </>
      )}

      {view === "months" && (
        <div className={styles.gridGeneric}>
          {MONTHS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => selectMonth(i)}
              className={cn(
                styles.cell,
                selected && isSameMonth(setMonth(anchor, i), selected) && isSameYear(anchor, selected) && styles.cellSelected,
                isSameMonth(setMonth(anchor, i), new Date()) && isSameYear(anchor, new Date()) && styles.cellToday
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {view === "years" && (
        <div className={styles.gridGeneric}>
          {years.map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => selectYear(year)}
              className={cn(
                styles.cell,
                selected && year === selected.getFullYear() && styles.cellSelected,
                year === new Date().getFullYear() && styles.cellToday
              )}
            >
              {year}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
