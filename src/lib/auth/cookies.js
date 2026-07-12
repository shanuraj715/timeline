export const ACCESS_COOKIE = "tl_access";
export const REFRESH_COOKIE = "tl_refresh";

const isProd = process.env.NODE_ENV === "production";

export function setAccessCookie(response, token) {
  response.cookies.set(ACCESS_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60, // 15 minutes, mirrors the JWT's own expiry
  });
}

export function setRefreshCookie(response, token, { rememberMe }) {
  response.cookies.set(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/api/auth",
    // Omitting maxAge for non-"remember me" logins makes it a session
    // cookie that clears when the browser closes; the Session document's
    // own expiresAt is the durable backstop either way.
    ...(rememberMe ? { maxAge: 30 * 24 * 60 * 60 } : {}),
  });
}

export function clearAuthCookies(response) {
  response.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { path: "/api/auth", maxAge: 0 });
}
