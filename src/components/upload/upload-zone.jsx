"use client";

import { useRef } from "react";
import { FolderUp, ImageUp, Plus } from "lucide-react";
import { useUpload } from "@/components/providers/upload-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import styles from "@/components/upload/upload-zone.module.scss";

// Drag-and-drop upload was deliberately removed from this page — uploading
// here only ever goes through the "+" button below (Settings → Library has
// its own separate upload UI). No react-dropzone/onDrop wiring on the root
// element anymore, so dropping a file onto the timeline does nothing.
export function UploadZone({ slug, canUpload, children }) {
  const { enqueue } = useUpload(slug);
  const filePickerRef = useRef(null);
  const folderPickerRef = useRef(null);

  return (
    <div className={styles.zone}>
      {children}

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
    </div>
  );
}
