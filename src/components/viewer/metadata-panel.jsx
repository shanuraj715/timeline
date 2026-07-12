"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Calendar,
  Heart,
  Loader2,
  MapPin,
  Tag,
  Trash2,
  Upload as UploadIcon,
  Users,
  X,
} from "lucide-react";
import { useUpdateMedia, useDeleteMedia } from "@/hooks/useDayMedia";
import { permissions } from "@/lib/rbac/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import styles from "@/components/viewer/metadata-panel.module.scss";

export function MetadataPanel({ media, role, onClose, onDeleted }) {
  const canEdit = permissions.editMediaMetadata(role);
  const canDelete = permissions.deleteMedia(role);
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();

  const [title, setTitle] = useState(media.title || "");
  const [description, setDescription] = useState(media.description || "");
  const [locationName, setLocationName] = useState(media.location?.name || "");
  const [tagsInput, setTagsInput] = useState((media.tags || []).join(", "));
  const [peopleInput, setPeopleInput] = useState((media.people || []).join(", "));

  // Intentionally re-syncs only when navigating to a *different* item
  // (media.id changes) — not on every field. Including the other media.*
  // fields here would also re-fire this effect after our own optimistic
  // save/refetch of the current item, clobbering whatever the user is
  // mid-typing with the server's echoed-back value.
  useEffect(() => {
    setTitle(media.title || "");
    setDescription(media.description || "");
    setLocationName(media.location?.name || "");
    setTagsInput((media.tags || []).join(", "));
    setPeopleInput((media.people || []).join(", "));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media.id]);

  function parseList(value) {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }

  async function save(partial) {
    try {
      await updateMedia.mutateAsync({ id: media.id, ...partial });
      toast.success("Saved");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function toggleFavorite() {
    await save({ favorite: !media.favorite });
  }

  async function handleDelete() {
    try {
      await deleteMedia.mutateAsync(media.id);
      toast.success("Moved to trash");
      onDeleted?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <motion.aside
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 40, opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
      className={styles.panel}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>Info</h2>
        <div className={styles.headerActions}>
          <Button variant="ghost" size="icon-sm" className={styles.iconButton} onClick={toggleFavorite}>
            <Heart size={16} className={media.favorite ? styles.favoriteActive : undefined} />
          </Button>
          <Button variant="ghost" size="icon-sm" className={styles.iconButton} onClick={onClose}>
            <X size={16} />
          </Button>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.dateRow}>
          <Calendar size={16} />
          {format(new Date(media.captureDate), "EEEE, MMMM d, yyyy · h:mm a")}
        </div>

        {canEdit ? (
          <>
            <div className={styles.fieldGroup}>
              <Label className="text-white/60 dark:text-white/60">Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => title !== media.title && save({ title })}
                className="border-white/15 bg-white/5 text-white placeholder:text-white/40 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40"
                placeholder="Add a title"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className="text-white/60 dark:text-white/60">Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => description !== media.description && save({ description })}
                className="border-white/15 bg-white/5 text-white placeholder:text-white/40 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40"
                placeholder="Add a description"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className="flex items-center gap-1.5 text-white/60 dark:text-white/60">
                <MapPin size={14} /> Location
              </Label>
              <Input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                onBlur={() =>
                  locationName !== (media.location?.name || "") &&
                  save({ location: { ...media.location, name: locationName } })
                }
                className="border-white/15 bg-white/5 text-white placeholder:text-white/40 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40"
                placeholder="Add a place"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className="flex items-center gap-1.5 text-white/60 dark:text-white/60">
                <Tag size={14} /> Tags
              </Label>
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                onBlur={() => save({ tags: parseList(tagsInput) })}
                className="border-white/15 bg-white/5 text-white placeholder:text-white/40 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40"
                placeholder="beach, birthday, family"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className="flex items-center gap-1.5 text-white/60 dark:text-white/60">
                <Users size={14} /> People
              </Label>
              <Input
                value={peopleInput}
                onChange={(e) => setPeopleInput(e.target.value)}
                onBlur={() => save({ people: parseList(peopleInput) })}
                className="border-white/15 bg-white/5 text-white placeholder:text-white/40 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40"
                placeholder="Mom, Dad"
              />
            </div>
          </>
        ) : (
          <>
            {media.title && <p className={styles.readTitle}>{media.title}</p>}
            {media.description && <p className={styles.readDescription}>{media.description}</p>}
            {media.location?.name && (
              <div className={styles.metaRow}>
                <MapPin size={16} /> {media.location.name}
              </div>
            )}
            {media.tags?.length > 0 && (
              <div className={styles.tagList}>
                {media.tags.map((t) => (
                  <span key={t} className={styles.tag}>
                    {t}
                  </span>
                ))}
              </div>
            )}
            {media.people?.length > 0 && (
              <div className={styles.metaRow}>
                <Users size={16} /> {media.people.join(", ")}
              </div>
            )}
          </>
        )}

        <Separator className="bg-white/10 dark:bg-white/10" />

        <div className={styles.uploadedRow}>
          <UploadIcon size={14} />
          Uploaded {format(new Date(media.createdAt), "MMM d, yyyy")}
        </div>

        {canDelete && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="mt-2 justify-start text-(--color-danger) hover:bg-(--color-danger)/10 hover:text-(--color-danger)">
                <Trash2 size={16} /> Move to trash
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Move this to trash?</AlertDialogTitle>
                <AlertDialogDescription>
                  You can restore it from Trash within 30 days.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} disabled={deleteMedia.isPending}>
                  {deleteMedia.isPending && <Loader2 size={16} className={styles.spinIcon} />}
                  Move to trash
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </motion.aside>
  );
}
