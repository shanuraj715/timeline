import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import {
  getCurrentUser,
  unauthorized,
  forbidden,
  getTimelineAndMembership,
  checkPermission,
  clientIp,
} from "@/lib/auth/guards";
import { badRequest, serverError } from "@/lib/apiError";
import { verifyCsrf } from "@/lib/auth/csrf";
import { validateMediaFile } from "@/lib/media/fileValidation";
import { computeChecksum } from "@/lib/media/checksum";
import { extractImageExif } from "@/lib/media/exif";
import { generateImageDerivatives } from "@/lib/media/thumbnail";
import { dayKeyFor } from "@/lib/media/dayKey";
import { syncDaySummary } from "@/lib/media/daySummary";
import { storage, buildStorageKey } from "@/lib/storage";
import { signMediaToken } from "@/lib/auth/mediaToken";
import { logActivity } from "@/lib/logger";
import { serializeMedia } from "@/lib/media/serialize";

const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_SIZE_MB || 500) * 1024 * 1024;
// Generous headroom over a single file's limit for a multi-file batch request.
const MAX_BATCH_BYTES = MAX_UPLOAD_BYTES * 10;

/** Flat, paginated media listing (newest first) for the dashboard's Media Library / Upload Manager view. */
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("viewTimeline", membership);
  if (permError) return permError;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status"); // pending | processing | ready | failed | null (all)

  const query = { timelineId: timeline._id, deletedAt: null };
  if (status) query.processingStatus = status;

  // Page-number pagination (not the cursor style the rest of this route
  // used to use) — the Media Library tab needs to jump directly to an
  // arbitrary page, which a cursor can't do.
  const pageParam = searchParams.get("page");
  if (pageParam !== null) {
    const limit = Math.min(Number(searchParams.get("limit")) || 60, 100);
    const page = Math.max(Number(pageParam) || 1, 1);

    try {
      const [items, total] = await Promise.all([
        Media.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Media.countDocuments(query),
      ]);

      return NextResponse.json({
        media: items.map((item) =>
          serializeMedia(item, signMediaToken({ mediaId: item._id, timelineId: timeline._id, userId: user._id }))
        ),
        page,
        pageCount: Math.max(Math.ceil(total / limit), 1),
        total,
      });
    } catch (err) {
      return serverError(err, "Failed to load media library");
    }
  }

  // Legacy cursor mode, kept for any other caller of this route.
  const cursor = searchParams.get("cursor");
  const limit = Math.min(Number(searchParams.get("limit")) || 60, 100);
  if (cursor) query.createdAt = { $lt: new Date(cursor) };

  try {
    const items = await Media.find(query).sort({ createdAt: -1 }).limit(limit + 1);
    const hasMore = items.length > limit;
    const cursorPage = hasMore ? items.slice(0, limit) : items;

    return NextResponse.json({
      media: cursorPage.map((item) =>
        serializeMedia(item, signMediaToken({ mediaId: item._id, timelineId: timeline._id, userId: user._id }))
      ),
      hasMore,
      nextCursor: hasMore ? cursorPage[cursorPage.length - 1].createdAt.toISOString() : null,
    });
  } catch (err) {
    return serverError(err, "Failed to load media library");
  }
}

export async function POST(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  // Reject oversized requests by their declared Content-Length before
  // request.formData() gets a chance to buffer the whole multipart body into
  // memory — the per-file size check below runs too late to prevent that.
  // (A reverse proxy in front of this app should enforce its own body-size
  // cap too — see README — since Content-Length can be omitted or spoofed.)
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BATCH_BYTES) {
    return NextResponse.json(
      { error: "Upload batch is too large", code: "PAYLOAD_TOO_LARGE" },
      { status: 413 }
    );
  }

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("uploadMedia", membership);
  if (permError) return permError;
  if (membership.role === "editor" && !timeline.settings.allowMemberUploads) {
    return forbidden("The timeline owner has disabled uploads from editors");
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Expected multipart/form-data");
  }

  const files = form.getAll("files").filter((f) => typeof f !== "string");
  if (files.length === 0) return badRequest("No files were provided");

  let clientDates = [];
  try {
    clientDates = JSON.parse(form.get("clientDates") || "[]");
  } catch {
    clientDates = [];
  }

  const ip = await clientIp();
  const results = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    results.push(
      await processOneUpload({
        file,
        clientDate: clientDates[i],
        timeline,
        userId: user._id,
        ip,
      })
    );
  }

  return NextResponse.json({ results }, { status: 201 });
}

async function processOneUpload({ file, clientDate, timeline, userId, ip }) {
  const filename = file.name || "upload";

  if (file.size > MAX_UPLOAD_BYTES) {
    return { filename, status: "failed", error: `File exceeds the ${MAX_UPLOAD_BYTES / 1024 / 1024}MB limit` };
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const validation = await validateMediaFile(buffer);
  if (!validation.valid) {
    return { filename, status: "failed", error: validation.reason };
  }

  const checksum = computeChecksum(buffer);
  const duplicate = await Media.findOne({ timelineId: timeline._id, checksum, deletedAt: null });
  if (duplicate) {
    return { filename, status: "duplicate", mediaId: duplicate._id.toString() };
  }

  let captureDate = null;
  let captureDateSource = "upload";

  if (validation.type === "image") {
    const exif = await extractImageExif(buffer);
    if (exif.captureDate) {
      captureDate = exif.captureDate;
      captureDateSource = "exif";
    }
  }
  if (!captureDate && clientDate) {
    const parsed = new Date(clientDate);
    if (!Number.isNaN(parsed.getTime())) {
      captureDate = parsed;
      captureDateSource = "manual";
    }
  }
  if (!captureDate) captureDate = new Date();

  const dayKey = dayKeyFor(captureDate);
  const mediaId = new mongoose.Types.ObjectId();

  const originalKey = buildStorageKey({
    timelineId: timeline._id,
    dayKey,
    mediaId,
    extension: validation.extension,
    variant: "original",
  });
  await storage.write(originalKey, buffer);

  const baseDoc = {
    _id: mediaId,
    timelineId: timeline._id,
    uploaderId: userId,
    type: validation.type,
    storageKey: originalKey,
    checksum,
    mimeType: validation.mime,
    originalFilename: filename,
    size: file.size,
    captureDate,
    captureDateSource,
    dayKey,
  };

  let media;

  if (validation.type === "image") {
    try {
      const { width, height, thumbnailBuffer, previewBuffer } = await generateImageDerivatives(buffer);

      const thumbnailKey = buildStorageKey({
        timelineId: timeline._id,
        dayKey,
        mediaId,
        extension: ".webp",
        variant: "thumbnail",
      });
      const previewKey = buildStorageKey({
        timelineId: timeline._id,
        dayKey,
        mediaId,
        extension: ".webp",
        variant: "preview",
      });
      await Promise.all([
        storage.write(thumbnailKey, thumbnailBuffer),
        storage.write(previewKey, previewBuffer),
      ]);

      media = await Media.create({
        ...baseDoc,
        width,
        height,
        thumbnailKey,
        previewKey,
        processingStatus: "ready",
      });
    } catch (err) {
      media = await Media.create({
        ...baseDoc,
        processingStatus: "failed",
        processingError: "Could not generate a thumbnail for this image",
        processingAttempts: 1,
        lastAttemptAt: new Date(),
      });
      console.error("Image processing failed:", err);
    }
  } else {
    // Video thumbnailing is deferred to the background worker (scripts/worker.js).
    media = await Media.create({ ...baseDoc, processingStatus: "pending" });
  }

  if (media.processingStatus === "ready") {
    await syncDaySummary(timeline._id, dayKey);
  }

  await logActivity({
    userId,
    timelineId: timeline._id,
    action: "media_uploaded",
    targetType: "media",
    targetId: media._id,
    metadata: { type: validation.type, filename },
    ip,
  });

  const token = signMediaToken({ mediaId: media._id, timelineId: timeline._id, userId });

  return {
    filename,
    status: media.processingStatus,
    mediaId: media._id.toString(),
    dayKey,
    token,
  };
}
