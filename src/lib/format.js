export function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  // The storage unit is defined as a binary 100 MiB (see backend's
  // storageUnitBytes), which is exactly why whole-unit totals like 1000 MB
  // land on a clean number here. Dividing by 1024 again to get GB breaks
  // that cleanliness (1100 MB / 1024 = 1.07, not the 1.1 a user buying in
  // clean 100 MB steps expects) — /1000 matches how people actually scale
  // MB to GB colloquially, so whole-unit totals stay clean past the GB
  // threshold too (1100 → 1.10, 1200 → 1.20).
  if (mb >= 1024) return `${(mb / 1000).toFixed(2)} GB`;
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
}
