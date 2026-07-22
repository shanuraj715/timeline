"use client";

import { useCallback, useState } from "react";
import Cropper from "react-easy-crop";
import { Loader2, ZoomIn } from "lucide-react";
import { getCroppedImageBlob } from "@/lib/cropImage";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import styles from "./avatar-crop-dialog.module.scss";

// Every selected image goes through this, square or not — react-easy-crop
// is locked to aspect={1} (see below), so the output is always a square
// region regardless of what was picked, rather than rejecting a non-square
// image and asking the user to go find/make one themselves. `cropShape`
// is "round" purely as a preview guide (avatars render circular — see
// user-menu.jsx's <Avatar>) — the actual exported region is still the full
// square bounding box, since the backend (lib/media/avatar.js) needs a
// real square file, not a pre-masked circle.
export function AvatarCropDialog({ open, imageSrc, onCancel, onConfirm }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [saving, setSaving] = useState(false);

  const onCropComplete = useCallback((_croppedArea, pixels) => {
    setCroppedAreaPixels(pixels);
  }, []);

  async function handleConfirm() {
    if (!croppedAreaPixels) return;
    setSaving(true);
    try {
      const blob = await getCroppedImageBlob(imageSrc, croppedAreaPixels);
      await onConfirm(blob);
    } finally {
      setSaving(false);
    }
  }

  function handleOpenChange(next) {
    // Only the Cancel/Confirm buttons and the backdrop/Esc close this —
    // an in-progress upload shouldn't be interruptible by an accidental
    // outside click.
    if (!next && !saving) onCancel();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={styles.content}>
        <DialogHeader>
          <DialogTitle>Crop your photo</DialogTitle>
          <DialogDescription>Drag to reposition, use the slider to zoom.</DialogDescription>
        </DialogHeader>

        <div className={styles.cropArea}>
          {imageSrc && (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          )}
        </div>

        <div className={styles.zoomRow}>
          <ZoomIn size={16} className={styles.zoomIcon} />
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className={styles.zoomSlider}
            aria-label="Zoom"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={saving || !croppedAreaPixels}>
            {saving && <Loader2 size={16} className={styles.spinIcon} />}
            Save photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
