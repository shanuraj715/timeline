"use client";

import { useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { motion, AnimatePresence } from "framer-motion";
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
  parseISO,
  setMonth,
  setYear,
  startOfMonth,
  startOfWeek,
  subMonths,
  subYears,
} from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/shared/date-picker.module.scss";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), "MMM"));
const EASE = [0.32, 0.72, 0, 1];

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

// Theme-aware version of viewer/media-date-time-picker.jsx's calendar —
// that one is hardcoded always-dark (it only ever opens inside the
// immersive, theme-invariant media viewer), so it can't be reused as-is on
// pages that respect the site's own light/dark toggle (register, profile,
// complete-profile). Same Radix Popover + date-fns + framer-motion
// approach, restyled with the theme-reactive `glass()` mixin instead of
// the hardcoded-dark `glass-surface`, date-only (no time-of-day stepper —
// none of this component's call sites collect anything but a date), and
// with an extra month/year drill-down level so a birth year decades back
// doesn't require clicking "previous month" hundreds of times.
export function DatePicker({ id, value, onChange, placeholder = "Select date" }) {
  const selected = value ? parseISO(value) : null;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("days"); // "days" | "months" | "years"
  const [anchor, setAnchor] = useState(selected || new Date());

  function openPopover(next) {
    setOpen(next);
    if (next) {
      setAnchor(selected || new Date());
      setView("days");
    }
  }

  function selectDay(day) {
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  }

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
    <PopoverPrimitive.Root open={open} onOpenChange={openPopover}>
      <PopoverPrimitive.Trigger asChild>
        <button type="button" id={id} className={styles.trigger}>
          <CalendarIcon size={16} className={styles.triggerIcon} />
          <span className={cn(!selected && styles.triggerPlaceholder)}>
            {selected ? format(selected, "d MMM yyyy") : placeholder}
          </span>
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <AnimatePresence>
          {open && (
            <PopoverPrimitive.Content asChild align="start" sideOffset={8} forceMount>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -6 }}
                transition={{ duration: 0.16, ease: EASE }}
                className={styles.content}
              >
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
                          onClick={() => selectDay(day)}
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
              </motion.div>
            </PopoverPrimitive.Content>
          )}
        </AnimatePresence>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
