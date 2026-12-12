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
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (en: string, bn: string) => string;
  user: UserSummary | null;
  loadingAuth: boolean;
  login: (email: string, password: string) => Promise<UserSummary>;
  loginWithToken: (token: string, user: UserSummary) => void;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [user, setUser] = useState<UserSummary | null>(null);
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
      const token = getStoredToken();
      if (token) {
        try {
          const me = await apiFetch<{ user: UserSummary }>("/api/v1/auth/me");
          setUser(me.user);
        } catch {
          setStoredToken(null);
        }
      }
      setLoadingAuth(false);
    })();
  }, []);

  const login = async (email: string, password: string): Promise<UserSummary> => {
    const res = await apiFetch<{ access_token: string; user: UserSummary }>("/api/v1/auth/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.access_token);
    setUser(res.user);
    return res.user;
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
        loadingAuth,
        login,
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
