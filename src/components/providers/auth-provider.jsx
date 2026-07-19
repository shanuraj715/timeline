"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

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
      value={{ user, loading, login, register, logout, completeProfile, changePassword, deleteAccount, refreshUser }}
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
