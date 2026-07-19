// Shared by every "select many, then act on all of them" panel (media
// library, trash) — extracted after a real bug: each of those had its own
// copy of this loop that (a) collapsed every failure into one generic "N
// item(s) could not be X" toast, throwing away the server's actual reason
// (e.g. "You do not have permission to do this" after a role was revoked
// mid-session), and (b) cleared the *entire* selection afterward regardless
// of outcome, so a rejected action still visually looked like it had gone
// through. Both made a permission failure indistinguishable from success.
export async function runBulkAction(ids, action) {
  const results = await Promise.allSettled(ids.map((id) => action(id)));
  const succeeded = ids.filter((_, i) => results[i].status === "fulfilled");
  const failed = ids.filter((_, i) => results[i].status === "rejected");
  const firstError = results.find((r) => r.status === "rejected")?.reason;
  return { succeeded, failed, firstError };
}

// Only worth appending when every failure is presumed to share the same
// cause (all of them failed) — for a mixed success/failure batch the first
// error might not explain the others, so the generic count stays accurate
// instead of potentially misleading.
export function bulkFailureMessage(verb, ids, failed, firstError) {
  const detail = failed.length === ids.length && firstError?.message ? `: ${firstError.message}` : "";
  return `${failed.length} item${failed.length === 1 ? "" : "s"} could not be ${verb}${detail}`;
}
