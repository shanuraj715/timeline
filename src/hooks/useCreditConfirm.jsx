"use client";

import { useCallback, useRef, useState } from "react";
import { Coins } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import styles from "@/hooks/useCreditConfirm.module.scss";

/**
 * Gate any credit-spending action behind an explicit confirmation —
 * `confirmSpend({ cost, description })` resolves `true`/`false` once the
 * user responds, and the caller only proceeds (i.e. only calls the mutation
 * that actually deducts credits server-side) after a `true`. Render the
 * returned `dialog` once, anywhere in the component tree.
 */
export function useCreditConfirm() {
  const [request, setRequest] = useState(null); // { cost, description } | null
  const resolveRef = useRef(null);

  const confirmSpend = useCallback(({ cost, description }) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setRequest({ cost, description });
    });
  }, []);

  function respond(result) {
    resolveRef.current?.(result);
    resolveRef.current = null;
    setRequest(null);
  }

  const dialog = (
    <AlertDialog open={Boolean(request)} onOpenChange={(open) => !open && respond(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className={styles.titleRow}>
            <Coins size={18} /> Use {request?.cost} credit{request?.cost === 1 ? "" : "s"}?
          </AlertDialogTitle>
          <AlertDialogDescription>{request?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => respond(false)}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => respond(true)}>Confirm & spend</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirmSpend, dialog };
}
