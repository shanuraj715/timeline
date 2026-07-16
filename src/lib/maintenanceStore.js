// Plain module-level store (the useSyncExternalStore pattern), not React
// state — apiClient.js needs to flip this from plain fetch-wrapper code
// with no component instance of its own, and the gate that reacts to it
// (components/providers/maintenance-gate.jsx) lives far away in the tree
// from any given call site. No extra dependency needed for something this
// small.
let state = { active: false, message: "" };
const listeners = new Set();

export function getMaintenanceSnapshot() {
  return state;
}

export function setMaintenance(next) {
  if (state.active === next.active && state.message === next.message) return;
  state = next;
  listeners.forEach((listener) => listener());
}

export function subscribeMaintenance(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
