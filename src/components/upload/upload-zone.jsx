"use client";

import { useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { FolderUp, ImageUp, Plus, UploadCloud } from "lucide-react";
import { useUpload } from "@/hooks/useUpload";
import { UploadQueuePanel } from "@/components/upload/upload-queue-panel";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import styles from "@/components/upload/upload-zone.module.scss";

const ACCEPTED = {
  "image/jpeg": [], "image/png": [], "image/webp": [], "image/gif": [],
  "image/heic": [], "image/heif": [], "image/tiff": [],
  "video/mp4": [], "video/quicktime": [], "video/webm": [], "video/x-matroska": [], "video/x-msvideo": [],
};

export function UploadZone({ slug, canUpload, children }) {
  const { queue, enqueue, clear } = useUpload(slug);
  const filePickerRef = useRef(null);
  const folderPickerRef = useRef(null);

  const onDrop = useCallback((acceptedFiles) => enqueue(acceptedFiles), [enqueue]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    noClick: true,
    noKeyboard: true,
    disabled: !canUpload,
  });

  return (
    <div {...getRootProps()} className={styles.zone}>
      <input {...getInputProps()} />

      {children}

      <AnimatePresence>
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={styles.dragOverlay}
          >
            <div className={styles.dragCard}>
              <UploadCloud size={32} className={styles.dragIcon} />
              <p className={styles.dragText}>Drop to add to this timeline</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {canUpload && (
        <div className={styles.fabWrapper}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" className={styles.fabButton}>
                <Plus size={20} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start">
              <DropdownMenuItem onSelect={() => filePickerRef.current?.click()}>
                <ImageUp size={16} /> Choose photos &amp; videos
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => folderPickerRef.current?.click()}>
                <FolderUp size={16} /> Choose a folder
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <input
            ref={filePickerRef}
            type="file"
            multiple
            accept="image/*,video/*"
            className={styles.hiddenInput}
            onChange={(e) => {
              if (e.target.files?.length) enqueue(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={folderPickerRef}
            type="file"
            multiple
            webkitdirectory=""
            directory=""
            className={styles.hiddenInput}
            onChange={(e) => {
              if (e.target.files?.length) enqueue(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      )}

      <UploadQueuePanel queue={queue} onClear={clear} />
    </div>
  );
}
