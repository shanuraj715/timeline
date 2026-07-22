"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import styles from "@/components/dashboard/edit-date-time-dialog.module.scss";

export function EditDateTimeDialog({ open, onOpenChange, media, onSave, isSubmitting }) {
  const [date, setDate] = useState(new Date());

  useEffect(() => {
    if (open && media) setDate(new Date(media.captureDate));
  }, [open, media]);

  async function handleSave() {
    await onSave(date);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Modify date &amp; time</DialogTitle>
          <DialogDescription>This is what places it on the timeline.</DialogDescription>
        </DialogHeader>
        <div className={styles.field}>
          <Label>Date &amp; time</Label>
          <DateTimePicker value={date} onChange={setDate} />
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting && <Loader2 size={16} className={styles.spinIcon} />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
