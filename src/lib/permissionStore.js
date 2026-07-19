// Same pattern as maintenanceStore.js: apiClient.js has no component
// instance of its own to react from, and the thing that needs to react to
// a permission failure (refetching whatever query drove the now-stale
// "canUpload"/"canEdit"/etc UI) lives far away in the tree from any given
// call site. A revoked/demoted member's already-open tab has no other way
// to learn its role changed short of a manual page reload — every 403 the
// backend ever sends back for the current session's own actions is real,
// current information about what they can do right now, so it's always
// correct to react to it, not just for the specific action that triggered it.
const listeners = new Set();

export function notifyForbidden() {
  listeners.forEach((listener) => listener());
}

export function subscribeForbidden(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
