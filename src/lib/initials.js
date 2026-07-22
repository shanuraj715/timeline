// Shared by user-menu.jsx and dashboard/profile/page.jsx — both render an
// Avatar fallback from the same name.
export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
