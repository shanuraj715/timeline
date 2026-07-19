"use client";

import { useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { motion, AnimatePresence } from "framer-motion";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Calendar as CalendarIcon, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/viewer/media-date-time-picker.module.scss";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const EASE = [0.32, 0.72, 0, 1];

function monthGrid(anchor) {
  const start = startOfWeek(startOfMonth(anchor));
  const end = endOfWeek(endOfMonth(anchor));
  return eachDayOfInterval({ start, end });
}

// Replaces the browser's own native <input type="datetime-local"> — that
// widget's calendar/clock popup is rendered by the OS/browser shell, so it
// can't be given the glass treatment the rest of this always-dark panel
// uses (only a couple of pseudo-elements on the field itself were ever
// stylable). This is a fully custom popover instead: same Radix Popover
// primitive already used elsewhere in the app for positioning/dismissal,
// date-fns (already a dependency) for the calendar grid, framer-motion for
// the open/close animation — no new dependencies.
export function MediaDateTimePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [monthAnchor, setMonthAnchor] = useState(value);

  function selectDay(day) {
    const next = new Date(day);
    next.setHours(value.getHours(), value.getMinutes(), 0, 0);
    onChange(next);
  }

  function adjustHour(delta) {
    const next = new Date(value);
    next.setHours((next.getHours() + delta + 24) % 24);
    onChange(next);
  }

  function adjustMinute(delta) {
    const next = new Date(value);
    next.setMinutes((next.getMinutes() + delta + 60) % 60);
    onChange(next);
  }

  function goToNow() {
    const now = new Date();
    onChange(now);
    setMonthAnchor(now);
  }

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setMonthAnchor(value);
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button type="button" className={styles.trigger}>
          <CalendarIcon size={16} className={styles.triggerIcon} />
          {format(value, "d MMM yyyy · h:mm a")}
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
                <div className={styles.monthRow}>
                  <button
                    type="button"
                    className={styles.navButton}
                    onClick={() => setMonthAnchor((m) => subMonths(m, 1))}
                    aria-label="Previous month"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className={styles.monthLabel}>{format(monthAnchor, "MMMM yyyy")}</span>
                  <button
                    type="button"
                    className={styles.navButton}
                    onClick={() => setMonthAnchor((m) => addMonths(m, 1))}
                    aria-label="Next month"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div className={styles.weekdayRow}>
                  {WEEKDAYS.map((w, i) => (
                    <span key={i} className={styles.weekday}>
                      {w}
                    </span>
                  ))}
                </div>

                <div className={styles.dayGrid}>
                  {monthGrid(monthAnchor).map((day) => (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => selectDay(day)}
                      className={cn(
                        styles.day,
                        !isSameMonth(day, monthAnchor) && styles.dayOutside,
                        isSameDay(day, value) && styles.daySelected,
                        isToday(day) && styles.dayToday
                      )}
                    >
                      {format(day, "d")}
                    </button>
                  ))}
                </div>

                <div className={styles.timeRow}>
                  <TimeStepper label="hour" value={format(value, "HH")} onIncrement={() => adjustHour(1)} onDecrement={() => adjustHour(-1)} />
                  <span className={styles.timeSeparator}>:</span>
                  <TimeStepper label="minute" value={format(value, "mm")} onIncrement={() => adjustMinute(1)} onDecrement={() => adjustMinute(-1)} />
                  <button type="button" className={styles.nowButton} onClick={goToNow}>
                    Now
                  </button>
                </div>
              </motion.div>
            </PopoverPrimitive.Content>
          )}
        </AnimatePresence>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

function TimeStepper({ label, value, onIncrement, onDecrement }) {
  return (
    <div className={styles.stepper}>
      <button type="button" className={styles.stepperButton} onClick={onIncrement} aria-label={`Increase ${label}`}>
        <ChevronUp size={13} />
      </button>
      <span className={styles.stepperValue}>{value}</span>
      <button type="button" className={styles.stepperButton} onClick={onDecrement} aria-label={`Decrease ${label}`}>
        <ChevronDown size={13} />
      </button>
    </div>
  );
}
