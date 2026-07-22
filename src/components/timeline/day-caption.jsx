"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useUpdateDayCaption } from "@/hooks/useDays";
import styles from "@/components/timeline/day-caption.module.scss";

// Shared by vertical-timeline.jsx and day-node.jsx — both render one of
// these per day node, right under the date label. Saves silently on blur
// (like the day node itself, this sits directly in a scrolling list rather
// than a deliberate edit form, so a toast on every blur would fire far too
// often) but still surfaces a failure — an edit that silently didn't stick
// is worse than an occasional toast.
export function DayCaption({ slug, day, canEdit }) {
  const [value, setValue] = useState(day.caption || "");
  const updateCaption = useUpdateDayCaption(slug);

  useEffect(() => {
    setValue(day.caption || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.dayKey, day.caption]);

  async function handleBlur() {
    const trimmed = value.trim();
    if (trimmed === (day.caption || "")) return;
    try {
      await updateCaption.mutateAsync({ dayKey: day.dayKey, caption: trimmed });
    } catch (err) {
      toast.error(err.message || "Couldn't save that caption");
    }
  }

  if (!canEdit) {
    return day.caption ? <p className={styles.readOnly}>{day.caption}</p> : null;
  }

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleBlur}
      placeholder="Add a caption for this day"
      maxLength={300}
      className={styles.input}
    />
  );
}
