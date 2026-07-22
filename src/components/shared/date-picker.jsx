"use client";

import { useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { motion, AnimatePresence } from "framer-motion";
import { format, parseISO } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { CalendarGrid } from "@/components/shared/calendar-grid";
import styles from "@/components/shared/date-picker.module.scss";

const EASE = [0.32, 0.72, 0, 1];

// Theme-aware version of viewer/media-date-time-picker.jsx's calendar —
// that one is hardcoded always-dark (it only ever opens inside the
// immersive, theme-invariant media viewer), so it can't be reused as-is on
// pages that respect the site's own light/dark toggle (register, profile,
// complete-profile). Same Radix Popover + date-fns + framer-motion
// approach, restyled with the theme-reactive `glass()` mixin instead of
// the hardcoded-dark `glass-surface`, date-only (no time-of-day stepper —
// none of this component's call sites collect anything but a date) — see
// date-time-picker.jsx for the date+time sibling that shares its
// month/year drill-down (calendar-grid.jsx) but adds that stepper back.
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
                <CalendarGrid
                  anchor={anchor}
                  setAnchor={setAnchor}
                  view={view}
                  setView={setView}
                  selected={selected}
                  onSelectDay={selectDay}
                />
              </motion.div>
            </PopoverPrimitive.Content>
          )}
        </AnimatePresence>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
