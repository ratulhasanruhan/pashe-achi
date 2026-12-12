"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken } from "./api";

export type Lang = "en" | "bn";

export interface UserSummary {
  id: string;
  email: string;
  role: "volunteer" | "requester" | "org_verifier" | "reviewer" | "admin";
  organization_id?: string | null;
  organization_name?: string | null;
  display_name: string;
  public_slug?: string | null;
  label?: string;
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (en: string, bn: string) => string;
  user: UserSummary | null;
  personas: UserSummary[];
  loadingAuth: boolean;
  switchPersona: (userId: string) => Promise<void>;
  loginWithToken: (token: string, user: UserSummary) => void;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [user, setUser] = useState<UserSummary | null>(null);
  const [personas, setPersonas] = useState<UserSummary[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("pasheachi_lang", next);
    }
  };

  const t = useCallback((en: string, bn: string) => (lang === "bn" ? bn : en), [lang]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedLang = localStorage.getItem("pasheachi_lang") as Lang | null;
      if (savedLang === "en" || savedLang === "bn") setLangState(savedLang);
    }

    (async () => {
      try {
        const p = await apiFetch<{ personas: UserSummary[] }>("/api/v1/auth/personas", { auth: false });
        setPersonas(p.personas || []);
      } catch {
        // Production mode disables demo personas
      }

      const token = getStoredToken();
      if (token) {
        try {
          const me = await apiFetch<{ user: UserSummary }>("/api/v1/auth/me");
          setUser(me.user);
        } catch {
          setStoredToken(null);
        }
      } else {
        // Auto-sign into Ayesha Rahman for smooth first-time hackathon demo experience
        try {
          const res = await apiFetch<{ access_token: string; user: UserSummary }>("/api/v1/auth/demo-login", {
            method: "POST",
            auth: false,
            body: JSON.stringify({ user_id: "user_ayesha" }),
          });
          setStoredToken(res.access_token);
          setUser(res.user);
        } catch {
          // Ignore if demo login unavailable
        }
      }
      setLoadingAuth(false);
    })();
  }, []);

  const switchPersona = async (userId: string) => {
    const res = await apiFetch<{ access_token: string; user: UserSummary }>("/api/v1/auth/demo-login", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ user_id: userId }),
    });
    setStoredToken(res.access_token);
    setUser(res.user);
  };

  const loginWithToken = (token: string, nextUser: UserSummary) => {
    setStoredToken(token);
    setUser(nextUser);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        user,
        personas,
        loadingAuth,
        switchPersona,
        loginWithToken,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
