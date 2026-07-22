// In-memory (per Next.js process) tracker for the public-content fetch
// cache in backendClient.js — Next's own Data Cache exposes no public API
// to list what's cached or report hit/miss stats, so this exists purely to
// power the admin panel's cache report (see app/api/cache/route.js).
// Resets on every deploy/restart; that's fine, it's a diagnostic aid, not
// the cache itself (Next's Data Cache is unaffected by this file).
//
// Hit vs. miss is a HEURISTIC, not a direct signal from fetch() — Next
// doesn't expose "was this served from cache" to userland code. A Data
// Cache hit resolves in-process (sub-millisecond to a few ms); a real miss
// round-trips to the backend and then to MongoDB Atlas over the internet,
// which consistently takes longer than this threshold even on a fast
// connection. Good enough for an admin-facing diagnostic; not exact.
const HIT_THRESHOLD_MS = 20;

const store = new Map(); // tag -> { lastGeneratedAt, purgedAt, hits, misses, lastElapsedMs, lastStatus, revalidateSeconds }

function entryFor(tag) {
  if (!store.has(tag)) {
    store.set(tag, {
      lastGeneratedAt: null,
      purgedAt: null,
      hits: 0,
      misses: 0,
      lastElapsedMs: null,
      lastStatus: null,
      revalidateSeconds: null,
    });
  }
  return store.get(tag);
}

/** Called after every tagged public fetch resolves. */
export function recordFetch(tag, elapsedMs, revalidateSeconds) {
  const e = entryFor(tag);
  const isHit = elapsedMs < HIT_THRESHOLD_MS;
  e.lastElapsedMs = Math.round(elapsedMs);
  e.lastStatus = isHit ? "hit" : "miss";
  e.revalidateSeconds = revalidateSeconds;
  if (isHit) {
    e.hits += 1;
  } else {
    e.misses += 1;
    e.lastGeneratedAt = new Date().toISOString();
  }
}

/** Called right after revalidateTag(tag) — Next treats the next request for this tag as needing fresh data. */
export function recordPurge(tag) {
  entryFor(tag).purgedAt = new Date().toISOString();
}

export function getReport() {
  return Array.from(store.entries()).map(([tag, e]) => ({ tag, ...e }));
}
