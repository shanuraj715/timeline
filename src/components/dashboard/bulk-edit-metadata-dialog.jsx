"use client";

import { useState } from "react";
import { Loader2, MapPin, Tag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import styles from "@/components/dashboard/bulk-edit-metadata-dialog.module.scss";

function parseList(value) {
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

// Tags/people are additive — merged into whatever each selected item
// already has, not replacing it — since the common real workflow is
// "tag this whole batch as 'Hawaii'" on top of whatever each photo already
// carries individually, not wiping out per-item tags that don't match.
// Location is a plain overwrite instead: a batch of photos all taken at
// the same place sharing one location string is the normal case, and
// there's no obvious "merge" semantics for a single text field the way
// there is for a list. The actual merge math happens in the caller
// (media-library-panel.jsx), which already has each selected item's
// current tags/people/location in memory — this dialog only ever collects
// what to add/set and hands it back.
export function BulkEditMetadataDialog({ open, onOpenChange, count, onApply, isSubmitting }) {
  const [tagsInput, setTagsInput] = useState("");
  const [peopleInput, setPeopleInput] = useState("");
  const [location, setLocation] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const addTags = parseList(tagsInput);
    const addPeople = parseList(peopleInput);
    const setLocationName = location.trim();
    if (!addTags.length && !addPeople.length && !setLocationName) return;

    await onApply({ addTags, addPeople, setLocationName: setLocationName || undefined });
    setTagsInput("");
    setPeopleInput("");
    setLocation("");
  }

  const hasChanges = Boolean(tagsInput.trim() || peopleInput.trim() || location.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Edit {count} item{count === 1 ? "" : "s"}
          </DialogTitle>
          <DialogDescription>
            Only the fields you fill in are changed. Tags and people are added on top of what each item
            already has — location replaces it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <Label htmlFor="bulk-tags">
              <Tag size={14} /> Add tags
            </Label>
            <Input
              id="bulk-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="beach, birthday, family"
              autoFocus
            />
          </div>
          <div className={styles.field}>
            <Label htmlFor="bulk-people">
              <Users size={14} /> Add people
            </Label>
            <Input
              id="bulk-people"
              value={peopleInput}
              onChange={(e) => setPeopleInput(e.target.value)}
              placeholder="Mom, Dad"
            />
          </div>
          <div className={styles.field}>
            <Label htmlFor="bulk-location">
              <MapPin size={14} /> Set location
            </Label>
            <Input
              id="bulk-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Add a place"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={!hasChanges || isSubmitting}>
              {isSubmitting && <Loader2 size={16} className={styles.spinIcon} />}
              Apply to {count} item{count === 1 ? "" : "s"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
