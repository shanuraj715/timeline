// Deliberately a plain Route Handler, not Next's special `app/sitemap.js`
// convention — that convention recomputes on every request/ISR interval,
// but this needs to serve the exact snapshot an admin generated on demand
// (see timeline-admin's Content → Sitemap tab). This just passes through
// whatever the backend's public sitemap route currently has stored.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

export async function GET() {
  const res = await fetch(`${BACKEND_URL}/api/public/sitemap`, { cache: "no-store" });
  if (!res.ok) return new Response("Not found", { status: 404 });

  const xml = await res.text();
  return new Response(xml, { status: 200, headers: { "Content-Type": "application/xml" } });
}
