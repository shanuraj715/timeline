"use client";

import { useGoogleSignInEnabled } from "@/lib/googleAuth";
import styles from "@/components/shared/google-signin-button.module.scss";

// A plain <a> to a full page navigation, not a click handler calling
// fetch/apiClient — the browser has to actually leave for Google's consent
// screen and come back (see timeline-backend's routes/auth.js /google and
// /google/callback), which isn't something a JSON API call can do.
export function GoogleSignInButton() {
  const enabled = useGoogleSignInEnabled();
  if (!enabled) return null;

  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/api/auth/google" className={styles.button}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className={styles.icon}>
        <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" />
        <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z" />
        <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
      </svg>
      Continue with Google
    </a>
  );
}
