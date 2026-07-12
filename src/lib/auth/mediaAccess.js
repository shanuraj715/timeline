import Media from "@/models/Media";
import Membership from "@/models/Membership";
import { verifyMediaToken } from "@/lib/auth/mediaToken";
import { getCurrentUser } from "@/lib/auth/guards";
import { permissions } from "@/lib/rbac/permissions";

/**
 * Authorizes a request for one media item, either via its short-TTL signed
 * token (fast path, no Membership lookup — see lib/auth/mediaToken.js) or,
 * if that's missing/expired, by falling back to a full cookie-session +
 * Membership check so direct/bookmarked links still work correctly.
 * Returns { media } on success, or null.
 */
export async function authorizeMediaAccess(mediaId, token) {
  const media = await Media.findOne({ _id: mediaId, deletedAt: null });
  if (!media) return null;

  if (token) {
    const payload = verifyMediaToken(token, mediaId);
    if (payload && payload.timelineId === media.timelineId.toString()) {
      return { media };
    }
  }

  const user = await getCurrentUser();
  if (!user) return null;

  const membership = await Membership.findOne({
    timelineId: media.timelineId,
    userId: user._id,
    status: "active",
  });
  if (!membership || !permissions.viewMedia(membership.role)) return null;

  return { media };
}
