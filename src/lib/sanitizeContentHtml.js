import sanitizeHtml from "sanitize-html";

// Shared allowlist for admin-authored HTML (CMS pages, footer HTML blocks).
// Sanitized as defense-in-depth against a compromised admin account or an
// editor bug, not because the author is untrusted — see [slug]/page.jsx.
const ALLOWED_TAGS = [
  "h1", "h2", "h3", "p", "br", "strong", "em", "u", "s", "a",
  "ul", "ol", "li", "blockquote", "code", "pre",
];

export function sanitizeContentHtml(html) {
  return sanitizeHtml(html || "", {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: ["href", "target", "rel"] },
  });
}
