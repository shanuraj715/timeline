"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Calendar,
  Camera,
  Download,
  Heart,
  Loader2,
  MapPin,
  Share2,
  Tag,
  Trash2,
  Upload as UploadIcon,
  Users,
  X,
} from "lucide-react";
import { useUpdateMedia, useDeleteMedia } from "@/hooks/useDayMedia";
import { useShareMedia } from "@/hooks/useMediaShare";
import { permissions } from "@/lib/rbac/permissions";
import { MediaDateTimePicker } from "@/components/viewer/media-date-time-picker";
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

function cameraTitle(camera) {
  return [camera.make, camera.model].filter(Boolean).join(" ");
}

function cameraSpecLine(camera) {
  const parts = [];
  if (camera.fNumber != null) parts.push(`f/${camera.fNumber}`);
  if (camera.exposureTime != null) {
    parts.push(camera.exposureTime < 1 ? `1/${Math.round(1 / camera.exposureTime)}s` : `${camera.exposureTime}s`);
  }
  if (camera.iso != null) parts.push(`ISO ${camera.iso}`);
  if (camera.focalLength != null) parts.push(`${camera.focalLength}mm`);
  return parts.join(" · ");
}

function mapUrl(location) {
  return `https://www.google.com/maps?q=${location.lat},${location.lng}`;
}

export function MetadataPanel({ media, role, onClose, onDeleted }) {
  const canEdit = permissions.editMediaMetadata(role);
  const canDelete = permissions.deleteMedia(role);
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();
  const shareMedia = useShareMedia();
  const hasLocation = media.location?.lat != null && media.location?.lng != null;

  const [title, setTitle] = useState(media.title || "");
  const [description, setDescription] = useState(media.description || "");
  const [locationName, setLocationName] = useState(media.location?.name || "");
  const [tagsInput, setTagsInput] = useState((media.tags || []).join(", "));
  const [peopleInput, setPeopleInput] = useState((media.people || []).join(", "));
  const [captureDate, setCaptureDate] = useState(new Date(media.captureDate));

  function resetForm() {
    setTitle(media.title || "");
    setDescription(media.description || "");
    setLocationName(media.location?.name || "");
    setTagsInput((media.tags || []).join(", "));
    setPeopleInput((media.people || []).join(", "));
    setCaptureDate(new Date(media.captureDate));
  }

  // Intentionally re-syncs only when navigating to a *different* item
  // (media.id changes) — not on every field. Including the other media.*
  // fields here would also re-fire this effect after our own save/refetch
  // of the current item, clobbering whatever the user is mid-editing with
  // the server's echoed-back value (which, now that Save is explicit
  // rather than autosave-on-blur, could be several fields into an
  // in-progress edit).
  useEffect(() => {
    resetForm();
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

  // Favorite is a quick one-tap action, not part of the edit form below —
  // it stays immediate rather than waiting on the Save button.
  async function toggleFavorite() {
    await save({ favorite: !media.favorite });
  }

  const isDirty =
    title !== (media.title || "") ||
    description !== (media.description || "") ||
    locationName !== (media.location?.name || "") ||
    tagsInput !== (media.tags || []).join(", ") ||
    peopleInput !== (media.people || []).join(", ") ||
    captureDate.getTime() !== new Date(media.captureDate).getTime();

  async function handleSave() {
    await save({
      title,
      description,
      location: { ...media.location, name: locationName },
      tags: parseList(tagsInput),
      people: parseList(peopleInput),
      captureDate: captureDate.toISOString(),
    });
  }

  async function handleShare() {
    try {
      const data = await shareMedia.mutateAsync(media.id);
      await navigator.clipboard.writeText(data.url);
      toast.success("Link copied — valid for 7 days");
    } catch (err) {
      toast.error(err.message);
    }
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
          {canEdit && (
            <Button variant="ghost" size="icon-sm" className={styles.iconButton} onClick={toggleFavorite}>
              <Heart size={16} className={media.favorite ? styles.favoriteActive : undefined} />
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" className={styles.iconButton} onClick={onClose}>
            <X size={16} />
          </Button>
        </div>
      </div>

      <div className={styles.content}>
        {canEdit ? (
          <div className={styles.fieldGroup}>
            <Label className={styles.fieldLabel}>
              <Calendar size={14} /> Date &amp; time
              {media.captureDateSource === "manual" && (
                <span className={styles.editedBadge} title="Manually adjusted from the original capture date">
                  edited
                </span>
              )}
            </Label>
            <MediaDateTimePicker value={captureDate} onChange={setCaptureDate} />
            <p className={styles.fieldHint}>
              This is what places it on the timeline — correct it if the wrong date is showing.
            </p>
          </div>
        ) : (
          <div className={styles.dateRow}>
            <Calendar size={16} />
            {format(new Date(media.captureDate), "EEEE, MMMM d, yyyy · h:mm a")}
          </div>
        )}

        <div className={styles.actionsRow}>
          <Button asChild variant="ghost" size="sm" className={styles.actionButton}>
            <a
              href={`${media.fileUrl}${media.fileUrl.includes("?") ? "&" : "?"}download=1`}
              download
            >
              <Download size={16} /> Download
            </a>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={styles.actionButton}
            onClick={handleShare}
            disabled={shareMedia.isPending}
          >
            {shareMedia.isPending ? <Loader2 size={16} className={styles.spinIcon} /> : <Share2 size={16} />}
            Share
          </Button>
        </div>

        {media.camera && (
          <div className={styles.metaRow}>
            <Camera size={16} />
            <div className={styles.cameraInfo}>
              {cameraTitle(media.camera) && <p className={styles.cameraTitle}>{cameraTitle(media.camera)}</p>}
              {media.camera.lens && <p className={styles.cameraDetail}>{media.camera.lens}</p>}
              {cameraSpecLine(media.camera) && (
                <p className={styles.cameraDetail}>{cameraSpecLine(media.camera)}</p>
              )}
            </div>
          </div>
        )}

        {canEdit ? (
          <>
            <div className={styles.fieldGroup}>
              <Label className={styles.fieldLabel}>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={styles.input}
                placeholder="Add a title"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className={styles.fieldLabel}>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={styles.input}
                placeholder="Add a description"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className={styles.fieldLabel}>
                <MapPin size={14} /> Location
              </Label>
              <Input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className={styles.input}
                placeholder="Add a place"
              />
              {hasLocation && (
                <a
                  href={mapUrl(media.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.mapLinkSecondary}
                >
                  View on map
                </a>
              )}
            </div>
            <div className={styles.fieldGroup}>
              <Label className={styles.fieldLabel}>
                <Tag size={14} /> Tags
              </Label>
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className={styles.input}
                placeholder="beach, birthday, family"
              />
            </div>
            <div className={styles.fieldGroup}>
              <Label className={styles.fieldLabel}>
                <Users size={14} /> People
              </Label>
              <Input
                value={peopleInput}
                onChange={(e) => setPeopleInput(e.target.value)}
                className={styles.input}
                placeholder="Mom, Dad"
              />
            </div>

            <div className={styles.editActions}>
              <Button
                type="button"
                variant="secondary"
                onClick={resetForm}
                disabled={!isDirty || updateMedia.isPending}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleSave} disabled={!isDirty || updateMedia.isPending}>
                {updateMedia.isPending && <Loader2 size={16} className={styles.spinIcon} />}
                Save
              </Button>
            </div>
          </>
        ) : (
          <>
            {media.title && <p className={styles.readTitle}>{media.title}</p>}
            {media.description && <p className={styles.readDescription}>{media.description}</p>}
            {media.location?.name && (
              <div className={styles.metaRow}>
                <MapPin size={16} />
                {hasLocation ? (
                  <a
                    href={mapUrl(media.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.mapLink}
                  >
                    {media.location.name}
                  </a>
                ) : (
                  media.location.name
                )}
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

        <Separator className={styles.separator} />

        <div className={styles.uploadedRow}>
          <UploadIcon size={14} />
          Uploaded {format(new Date(media.createdAt), "MMM d, yyyy")}
        </div>

        {canDelete && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className={styles.dangerButton}>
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
