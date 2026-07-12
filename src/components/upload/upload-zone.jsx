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
    <div {...getRootProps()} className="relative h-full">
      <input {...getInputProps()} />

      {children}

      <AnimatePresence>
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-(--color-accent)/10 backdrop-blur-sm"
          >
            <div className="flex flex-col items-center gap-3 rounded-(--radius-card) glass-panel px-10 py-8 shadow-(--shadow-lifted)">
              <UploadCloud className="h-8 w-8 text-(--color-accent)" />
              <p className="text-sm font-medium">Drop to add to this timeline</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {canUpload && (
        <div className="absolute bottom-6 left-6 z-20">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" className="h-12 w-12 rounded-full shadow-(--shadow-lifted)">
                <Plus className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start">
              <DropdownMenuItem onSelect={() => filePickerRef.current?.click()}>
                <ImageUp className="h-4 w-4" /> Choose photos &amp; videos
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => folderPickerRef.current?.click()}>
                <FolderUp className="h-4 w-4" /> Choose a folder
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <input
            ref={filePickerRef}
            type="file"
            multiple
            accept="image/*,video/*"
            className="hidden"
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
            className="hidden"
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
