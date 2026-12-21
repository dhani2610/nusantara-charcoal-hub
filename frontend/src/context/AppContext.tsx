"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  apiFetch,
  DEFAULT_SETTINGS,
  getStoredToken,
  setStoredToken,
  SiteSettings,
  User,
} from "@/lib/api";
import { applyThemeColors } from "@/lib/theme";

interface AppContextType {
  settings: SiteSettings;
  user: User | null;
  loadingAuth: boolean;
  lang: "id" | "en";
  setLang: (l: "id" | "en") => void;
  refreshSettings: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setAuthSession: (token: string, user: User) => void;
  logout: () => void;
  previewTheme: (primary: string, secondary: string, accent: string) => void;
}

const AppContext = createContext<AppContextType>({
  settings: DEFAULT_SETTINGS,
  user: null,
  loadingAuth: true,
  lang: "id",
  setLang: () => {},
  refreshSettings: async () => {},
  refreshUser: async () => {},
  setAuthSession: () => {},
  logout: () => {},
  previewTheme: () => {},
});

export function AppProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: SiteSettings;
}) {
  const [settings, setSettings] = useState<SiteSettings>(
    initialSettings || DEFAULT_SETTINGS
  );
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [lang, setLang] = useState<"id" | "en">("id");

  const previewTheme = useCallback(
    (primary: string, secondary: string, accent: string) => {
      applyThemeColors(primary, secondary, accent);
    },
    []
  );

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch<SiteSettings>("/api/settings");
      setSettings(data);
      // Respect user local theme preview if chosen, else apply global admin theme
      const localTheme =
        typeof window !== "undefined"
          ? localStorage.getItem("nch_custom_theme")
          : null;
      if (localTheme) {
        try {
          const parsed = JSON.parse(localTheme);
          applyThemeColors(parsed.primary, parsed.secondary, parsed.accent);
          return;
        } catch {}
      }
      applyThemeColors(
        data.theme_primary_color,
        data.theme_secondary_color,
        data.theme_accent_color
      );
    } catch {
      applyThemeColors(
        DEFAULT_SETTINGS.theme_primary_color,
        DEFAULT_SETTINGS.theme_secondary_color,
        DEFAULT_SETTINGS.theme_accent_color
      );
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoadingAuth(false);
      return;
    }
    try {
      const me = await apiFetch<User>("/api/auth/me");
      setUser(me);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    applyThemeColors(
      settings.theme_primary_color,
      settings.theme_secondary_color,
      settings.theme_accent_color
    );
    refreshSettings();
    refreshUser();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setAuthSession = (token: string, u: User) => {
    setStoredToken(token);
    setUser(u);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        user,
        loadingAuth,
        lang,
        setLang,
        refreshSettings,
        refreshUser,
        setAuthSession,
        logout,
        previewTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
