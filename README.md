# Timeline

A private, premium home for your family's photos and videos — preserved in chronological order, for decades.

Timeline presents your memories as a single horizontal timeline: the oldest photo on the left, the newest on the right, one node per day. It's built to feel like Apple Photos — glassmorphism, soft shadows, spacious layouts, quiet animations — and to still be fast and pleasant with tens of thousands of memories in a single collection.

This is a from-scratch, production-grade full-stack application. Nothing here is a template — every piece (auth, RBAC, media pipeline, timeline virtualization, search, admin) was built and tested end-to-end for this project.

## Contents

- [Features](#features)
- [Architecture at a glance](#architecture-at-a-glance)
- [Folder structure](#folder-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [MongoDB Atlas setup](#mongodb-atlas-setup)
- [Running locally](#running-locally)
- [Building for production](#building-for-production)
- [Deployment](#deployment)
- [Scripts](#scripts)
- [Security](#security)
- [Future improvements](#future-improvements)

## Features

**Timelines & privacy**
- Unlimited private timelines, each with a title, description, cover photo, unique slug (`/timeline/my-childhood`), settings, members, and per-member roles.
- A timeline is never publicly reachable — every request re-verifies the caller's membership server-side, regardless of what the slug is.

**Roles & permissions**
- Four roles per timeline — Owner, Admin, Editor, Viewer — defined once in [`src/lib/rbac/permissions.js`](src/lib/rbac/permissions.js) and enforced identically on every route.
- The same person can be an Owner of one timeline and a Viewer of another.
- Email-based invitations with expiring tokens; admins can change roles or remove members.

**Media**
- Drag-and-drop, click-to-browse, multi-file, and whole-folder upload.
- Images and videos are validated by their real file signature (not the browser-supplied MIME type), deduplicated by content checksum, and grouped into `originals/{timelineId}/{YYYYMMDD}/` on disk (or S3).
- Capture date comes from the file's own EXIF/metadata first — critical for scanned photos and old bulk imports where "uploaded" and "captured" can be years apart.
- Image thumbnails generate synchronously on upload (Sharp); video thumbnails are extracted by a small background worker (ffmpeg) that survives restarts and retries failures.
- Soft-delete/trash with 30-day recovery, swept by the same worker.

**The timeline itself**
- Virtualized horizontal scrolling (`@tanstack/react-virtual`) that stays smooth with very large collections — only the visible day-nodes are ever mounted.
- Mouse wheel, trackpad, click-drag panning, touch swipe, and keyboard (arrows/Home/End) all drive the same scroll position.
- Each day is one node; multiple memories on the same day stack into a single card that fans out on hover.
- Bidirectional infinite loading — scrolling toward either edge transparently fetches older or newer days.

**Viewer**
- A reskinned, glassmorphism lightbox (`yet-another-react-lightbox`) with pinch/scroll zoom, native video playback with HTTP range seeking, keyboard/swipe navigation, and a thumbnail filmstrip.
- Reaching the first or last memory of a day seamlessly continues into the adjacent day — the viewer isn't bounded by day-node stacks.
- A slide-in metadata panel for title, description, date, location, tags, people, and favorite — editable inline for Editors and above.

**Search**
- A Cmd/Ctrl+K command palette (`cmdk`) searching title, description, tags, and people, with facet chips for quick filtering by year, tag, or person, plus favorite/photo/video toggles.

**Admin & dashboard**
- Personal dashboard: your timelines, per-timeline settings, member management, a media library grid with bulk favorite/delete, trash, and an activity feed.
- A platform-wide `/admin` panel (gated by a `superadmin` flag, separate from per-timeline roles) with user/timeline management and a security event log.

**Security**
- JWT access tokens (15 min, httpOnly) + rotating opaque refresh tokens (httpOnly, replay-detected — reuse of an already-rotated token revokes every session for that account).
- Progressive brute-force lockout: 5 failed logins → 15 min, 10 → 1 hour, 20 → 24 hours, escalation persists across unlocks.
- Passwords hashed with bcrypt (12 rounds). Every mutating request is CSRF-checked (SameSite cookies + Origin + custom header). A Content-Security-Policy, HSTS, and the usual hardening headers are set on every response.
- Media is never statically served — every file/thumbnail request is authorized either by a real membership check or a short-lived signed access token minted at the point that check already happened.

## Architecture at a glance

- **Next.js 15 (App Router), JavaScript** — no TypeScript, per project requirements.
- **MongoDB Atlas + Mongoose** — see [`src/models`](src/models) for the schema. Day-nodes are backed by a materialized `DaySummary` collection (not a live aggregation), kept in sync whenever media becomes ready, is deleted/restored, or favorited — this is what keeps the timeline's pagination fast regardless of collection size.
- **Storage is pluggable** — [`src/lib/storage`](src/lib/storage) defines one interface with a local-filesystem driver (default, self-host convenience) and a real S3-compatible driver (AWS S3, Cloudflare R2, MinIO). Switch with `STORAGE_DRIVER`.
- **A persistent Node.js process is required**, not a serverless/edge deployment. Authenticated video range-streaming, ffmpeg, and local-disk storage all need a long-running process — see [Deployment](#deployment).
- **The background worker** (`scripts/worker.js`) is a separate process from the web server, polling for pending video-processing jobs and sweeping expired trash. State lives entirely in MongoDB, so a crash mid-job just leaves work to be picked up on the next poll.

## Folder structure

```
src/
  app/
    (auth)/{login,register}/          public auth pages
    (app)/dashboard/                  personal dashboard (timelines, settings, profile)
    timeline/[slug]/                  the horizontal timeline experience
    invite/[token]/                   invitation acceptance
    admin/                            platform admin panel (superadmin only)
    api/                              route handlers — see below
  components/
    timeline/                         horizontal timeline, day nodes, stacked cards
    viewer/                           lightbox + metadata panel
    upload/                           dropzone, upload queue
    search/                           command palette
    dashboard/, admin/                dashboard & admin panels
    ui/                               shadcn-style primitives (button, dialog, command, ...)
    shared/, providers/               logo, theme toggle, auth/query/theme providers
  hooks/                              React Query hooks — one file per domain
  lib/
    db/connect.js                    cached Mongoose connection
    auth/                             jwt, password, session (rotation), csrf, guards, rate limiting
    storage/                         local + S3 drivers behind one interface
    media/                           thumbnailing, EXIF, checksum, day-summary sync
    rbac/permissions.js               the entire permission matrix, in one place
    validation/                      zod schemas
  models/                            Mongoose schemas
scripts/
  worker.js                          background video processing + trash sweep
  seedSuperAdmin.js                  promote SUPERADMIN_EMAIL to superadmin after the fact
storage/                             local media root (gitignored)
```

Every API route under `src/app/api` follows the same shape: verify CSRF on mutations → load the current user → verify timeline membership/role → validate the body with zod → do the thing → log the activity.

## Getting started

**Requirements:** Node.js 20+ (the app will refuse to boot below Next.js's minimum of Node 18.18; Node 20 LTS is recommended), a MongoDB Atlas cluster, and ffmpeg (bundled automatically via `ffmpeg-static` — no separate install needed).

```bash
git clone <your-fork-url> timeline
cd timeline
npm install
cp .env.example .env   # then fill in the values — see below
npm run dev
```

Visit `http://localhost:3000`. The first account registered with the email in `SUPERADMIN_EMAIL` is automatically promoted to platform superadmin.

## Environment variables

All variables are documented in [`.env.example`](.env.example). The essentials:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Your Atlas connection string. |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MEDIA_TOKEN_SECRET` | Three **distinct** random secrets. Generate each with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `SUPERADMIN_EMAIL` | The account that gets platform-admin access on registration. |
| `STORAGE_DRIVER` | `local` (default) or `s3`. |
| `STORAGE_LOCAL_PATH` | Where local media lives on disk. Only used when `STORAGE_DRIVER=local`. |
| `S3_*` | Bucket, region, endpoint, and credentials. Only needed when `STORAGE_DRIVER=s3`. |
| `MAX_UPLOAD_SIZE_MB` | Per-file upload cap (default 500). |
| `APP_URL` | Your app's own origin — used for CSRF Origin checks and building invite links. |

Never commit `.env` — it's already gitignored.

## MongoDB Atlas setup

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. **Database Access** → add a database user with a strong password.
3. **Network Access** → allow your IP (or `0.0.0.0/0` for development only — restrict this in production to your server's IP).
4. **Connect** → "Drivers" → copy the `mongodb+srv://...` connection string into `MONGODB_URI`. If your password contains special characters (`#`, `@`, `:`, etc.), URL-encode them (e.g. `#` → `%23`) or the connection string will silently misparse.
5. For production, turn on Atlas's **Continuous Cloud Backup** — this app is meant to hold irreplaceable family media for decades; don't rely on a single copy.

Indexes are created automatically by Mongoose from the schemas in `src/models` the first time each model is used — no manual index setup needed.

## Running locally

```bash
npm run dev       # Next.js dev server, http://localhost:3000
npm run worker    # background worker, in a second terminal — needed for video thumbnails and trash cleanup
```

The dev server works fine without the worker running; videos will just stay in "processing" until you start it.

## Building for production

```bash
npm run build
npm start          # web process
node scripts/worker.js   # worker process, separately
```

## Deployment

**This app targets a persistent Node.js process — not Vercel or another serverless/edge platform.** Authenticated video range-streaming, ffmpeg, and (in local storage mode) the media files themselves all require a long-running process with a real filesystem. Deploy it to a VPS, Railway, Render, Fly.io, or similar — anywhere that runs `npm start` continuously.

**Docker (recommended):**

```bash
cp .env.example .env   # fill in real values
docker compose up -d --build
```

This starts two containers from the same image — `web` (the Next.js server) and `worker` (background processing) — sharing a Docker volume for local media storage. See [`Dockerfile`](Dockerfile) and [`docker-compose.yml`](docker-compose.yml).

**Storage in production:** local disk works but puts all your eggs in one basket — disk failure or a bad `docker volume rm` loses everything. For anything beyond personal experimentation, set `STORAGE_DRIVER=s3` and point it at AWS S3, Cloudflare R2, or another S3-compatible provider with versioning/replication enabled.

**Behind a reverse proxy:** if you put nginx/Caddy/a load balancer in front of this app (recommended, for TLS termination), also configure its own request body size limit (e.g. nginx's `client_max_body_size`) — the app enforces `MAX_UPLOAD_SIZE_MB` itself, but a proxy-level limit is a stronger first line of defense against oversized request bodies.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js dev server. |
| `npm run build` | Production build. |
| `npm start` | Start the built app. |
| `npm run lint` | ESLint. |
| `npm run worker` | Start the background worker (video processing + trash sweep). |
| `npm run seed:superadmin` | Promote the account matching `SUPERADMIN_EMAIL` to superadmin (for accounts that existed before the env var was set). |

## Security

- **Auth:** JWT access token (15 min) + rotating opaque refresh token, both httpOnly. Refresh-token reuse (a strong signal of theft) revokes every session on the account.
- **Brute force:** progressive per-account lockout (5→15min, 10→1hr, 20→24hr) plus IP-based rate limiting on login/register, in addition to the lockout.
- **CSRF:** SameSite cookies + Origin check + a custom header every mutating request must carry — verified in [`src/lib/auth/csrf.js`](src/lib/auth/csrf.js), applied to every POST/PATCH/PUT/DELETE route.
- **XSS:** React escapes all rendered content by default; the app never uses `dangerouslySetInnerHTML`. A `Content-Security-Policy` header adds defense-in-depth on top of that (see [`next.config.mjs`](next.config.mjs); it deliberately doesn't use a nonce-based `strict-dynamic` policy, to avoid the risk of a nonce-wiring mistake silently breaking hydration app-wide — noted as a future improvement below).
- **Uploads:** real file-type sniffing (magic bytes, not the client's declared MIME type), a per-file size cap, and an early `Content-Length` rejection before the multipart body is even parsed into memory.
- **Media access:** every timeline is membership-gated on every request; media files are served through authenticated route handlers (never `/public`), authorized either by a fresh membership check or a short-lived signed token.
- **Injection:** all API input is validated with zod at the boundary before it reaches a database query; Mongoose + typed schemas avoid raw query construction from user input.
- **Logging:** security events (logins, lockouts, token-reuse, admin actions) are logged separately from the family-facing activity feed, and are only visible to superadmins.

## Future improvements

Documented rather than silently deferred:

- **Nonce-based `strict-dynamic` CSP** in place of the current `unsafe-inline` script policy, once wired carefully enough not to risk breaking Next's own hydration scripts.
- **Queue-backed video processing** (BullMQ + Redis) if bulk imports ever get large enough that the current DB-polling worker becomes a bottleneck — the current approach was a deliberate scale/complexity tradeoff for a family-archive-sized workload.
- **Redis-backed rate limiting** if this is ever run across multiple instances — the current in-memory limiter is single-instance by design.
- **Transactional email** (invitations currently produce a copyable link rather than sending mail) via Resend/Postmark/SES.
- **Per-timeline timezone configuration** — day boundaries are currently computed in UTC for determinism; a family spread across timezones might want a configured "home" timezone per timeline instead.
- **HEIC/HEIF thumbnailing** depends on the underlying `sharp`/libvips build supporting it; if your deployment target's prebuilt binary doesn't, HEIC uploads will store successfully but fail thumbnail generation — worth checking on first deploy.
- **Duplicate resolution UI** — uploads are already deduplicated by checksum, but there's no UI yet for reviewing/merging near-duplicates (same photo re-exported at a different size).
