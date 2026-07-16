// Shared fetch wrapper for all client-side calls to our own API routes.
// Handles the CSRF header, and transparently does a silent refresh-and-retry
// once on a 401 so a 15-minute access token expiring mid-session doesn't
// interrupt the user. Concurrent 401s share a single in-flight refresh call.

import { setMaintenance } from "@/lib/maintenanceStore";

let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
      headers: { "X-Requested-With": "timeline-app" },
    })
      .then((res) => res.ok)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export class ApiError extends Error {
  constructor(message, { status, code, fieldErrors, lockUntil } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.lockUntil = lockUntil;
  }
}

export async function apiFetch(path, options = {}) {
  const isFormData = options.body instanceof FormData;

  const doFetch = () =>
    fetch(path, {
      ...options,
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        "X-Requested-With": "timeline-app",
        ...(options.headers || {}),
      },
    });

  let res = await doFetch();

  if (res.status === 401 && !options._retried && path !== "/api/auth/refresh") {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await doFetch();
    }
  }

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await res.json().catch(() => ({})) : null;

  // Every API call goes through this one function, so this is the single
  // interception point for "any API resolves with maintenance status" —
  // flips the global store, which components/providers/maintenance-gate.jsx
  // is watching to swap the whole app over to the maintenance screen. Still
  // throws below like any other error response so existing callers' own
  // error handling (toasts, etc.) doesn't need to know this code exists.
  if (res.status === 503 && data?.code === "MAINTENANCE_MODE") {
    setMaintenance({ active: true, message: data.error || "" });
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, {
      status: res.status,
      code: data?.code,
      fieldErrors: data?.fieldErrors,
      lockUntil: data?.lockUntil,
    });
  }

  return data;
}
