import sanitizeHtml from "sanitize-html";

// Shared allowlist for admin-authored HTML (CMS pages, footer HTML blocks).
// Sanitized as defense-in-depth against a compromised admin account or an
// editor bug, not because the author is untrusted — see [slug]/page.jsx.
// img/video/source come from the CMS media-upload endpoint (backend's
// /api/cms/media); iframe exists solely for YouTube embeds and is locked to
// YouTube's own hostnames via allowedIframeHostnames below, so a pasted
// arbitrary iframe (a real XSS/clickjacking vector) gets stripped rather
// than rendered.
// details/summary give a native, zero-JS accordion (e.g. for FAQ pages) —
// the browser handles expand/collapse and keyboard/screen-reader behavior,
// nothing to build or ship.
const ALLOWED_TAGS = [
  "h1", "h2", "h3", "p", "br", "strong", "em", "u", "s", "a",
  "ul", "ol", "li", "blockquote", "code", "pre",
  "img", "video", "source", "iframe",
  "details", "summary",
];

export function sanitizeContentHtml(html) {
  return sanitizeHtml(html || "", {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      video: ["src", "controls", "width", "height", "poster"],
      source: ["src", "type"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "title"],
      details: ["open"],
    },
    allowedSchemesByTag: {
      img: ["http", "https"],
      video: ["http", "https"],
      source: ["http", "https"],
    },
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com"],
    allowIframeRelativeUrls: false,
    // A `target="_blank"` link without `rel="noopener"` gives the opened
    // page `window.opener` access back to this tab (reverse tabnabbing) —
    // it could rewrite this tab to a phishing page while attention is on
    // the new one. Force it on rather than trust every CMS author to
    // remember it themselves.
    transformTags: {
      a: (tagName, attribs) =>
        attribs.target === "_blank"
          ? { tagName, attribs: { ...attribs, rel: "noopener noreferrer" } }
          : { tagName, attribs },
    },
  });
}
