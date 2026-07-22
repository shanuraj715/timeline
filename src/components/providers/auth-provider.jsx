"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";

const AuthContext = createContext(null);

// `initialUser` is what the root layout already resolved server-side (see
// app/layout.jsx) — seeding state with it means the header's UserMenu knows
// the signed-in user on first paint instead of rendering signed-out for a
// moment until refreshUser()'s own client-side round trip resolves. Still
// re-validated via refreshUser() below on mount either way, since a cookie
// can expire between the server render and this component mounting.
export function AuthProvider({ initialUser = null, children }) {
  const [user, setUser] = useState(initialUser);
  const [loading, setLoading] = useState(!initialUser);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async ({ email, password, rememberMe, recaptchaToken }) => {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, rememberMe, recaptchaToken }),
    });
    setUser(data.user);
    return data.user;
  }, []);

  // Forwards the whole payload as-is (firstName/lastName/email/password/dob/
  // gender/phone/country/recaptchaToken) rather than destructuring each
  // field by name — the register page already builds exactly the shape the
  // backend's registerSchema expects, so this doesn't need its own
  // field-by-field copy of that list to keep in sync.
  const register = useCallback(async (payload) => {
    const data = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async ({ everywhere = false } = {}) => {
    await apiFetch("/api/auth/logout", {
      method: "POST",
      body: JSON.stringify({ everywhere }),
    }).catch(() => {});
    setUser(null);
  }, []);

  // Used by /complete-profile — same dob/gender/phone/country shape
  // register() sends, just without the identity fields a Google signup
  // already has. Sets user directly from the response instead of relying
  // on a follow-up refreshUser() round trip.
  const completeProfile = useCallback(async ({ dob, gender, phone, country }) => {
    const data = await apiFetch("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify({ dob, gender, phone: phone || undefined, country: country || undefined }),
    });
    setUser(data.user);
    return data.user;
  }, []);

  // Used by the dashboard's "Manage profile" page — unlike completeProfile
  // above (onboarding, always sends dob+gender+phone+country together),
  // this forwards only whatever keys the caller actually passed, so editing
  // just one field doesn't require resending every other one. Matches the
  // backend's updateProfileSchema, which treats every field as optional.
  const updateProfile = useCallback(async (fields) => {
    const data = await apiFetch("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(fields),
    });
    setUser(data.user);
    return data.user;
  }, []);

  // Accepts either a File (unused today, kept for flexibility) or a plain
  // Blob — the profile page always passes a Blob now, the canvas output
  // from cropping (see avatar-crop-dialog.jsx), which has no filename of
  // its own unless one is given here.
  const uploadAvatar = useCallback(async (file) => {
    const formData = new FormData();
    formData.append("avatar", file, file.name || "avatar.webp");
    const data = await apiFetch("/api/auth/avatar", { method: "POST", body: formData });
    setUser(data.user);
    return data.user;
  }, []);

  const removeAvatar = useCallback(async () => {
    const data = await apiFetch("/api/auth/avatar", { method: "DELETE" });
    setUser(data.user);
    return data.user;
  }, []);

  // Keeps the current device signed in and revokes every other active
  // session — see the backend's POST /sessions/revoke-others for why this
  // is a separate endpoint from logout({everywhere: true}).
  const revokeOtherSessions = useCallback(async () => {
    return apiFetch("/api/auth/sessions/revoke-others", { method: "POST" });
  }, []);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    const data = await apiFetch("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setUser(null);
    return data;
  }, []);

  const deleteAccount = useCallback(async ({ password }) => {
    const data = await apiFetch("/api/auth/delete-account", {
      method: "POST",
      body: JSON.stringify({ password }),
    });
    setUser(null);
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        completeProfile,
        updateProfile,
        uploadAvatar,
        removeAvatar,
        revokeOtherSessions,
        changePassword,
        deleteAccount,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
