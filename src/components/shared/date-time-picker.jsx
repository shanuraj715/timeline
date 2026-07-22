"use client";

import { useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Calendar as CalendarIcon, ChevronDown, ChevronUp } from "lucide-react";
import { CalendarGrid } from "@/components/shared/calendar-grid";
import styles from "@/components/shared/date-time-picker.module.scss";

const EASE = [0.32, 0.72, 0, 1];

// Theme-aware sibling of viewer/media-date-time-picker.jsx — same Date
// value/onChange contract and the same day-grid + hour/minute steppers,
// but restyled with the theme-reactive `glass()` mixin (via calendar-
// grid.jsx, shared with date-picker.jsx) instead of that one's hardcoded-
// dark surface, for use outside the always-dark immersive viewer — e.g.
// the library tab's "Modify date/time" dialog, which sits on the site's
// normal light/dark chrome. Purely controlled: every change (day, hour,
// minute, "Now") calls onChange immediately, but nothing here talks to the
// server — the dialog wrapping this owns the actual Save/Cancel commit.
export function DateTimePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("days"); // "days" | "months" | "years"
  const [anchor, setAnchor] = useState(value);

  function openPopover(next) {
    setOpen(next);
    if (next) {
      setAnchor(value);
      setView("days");
    }
  }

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
    setAnchor(now);
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={openPopover}>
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
                <CalendarGrid
                  anchor={anchor}
                  setAnchor={setAnchor}
                  view={view}
                  setView={setView}
                  selected={value}
                  onSelectDay={selectDay}
                />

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
