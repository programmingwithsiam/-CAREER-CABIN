"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

export type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const STORAGE_KEY = "career-cabin-theme";
const subscribers = new Set<() => void>();

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => undefined,
  toggleTheme: () => undefined,
});

function getThemeSnapshot(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

function notifySubscribers() {
  subscribers.forEach((subscriber) => subscriber());
}

function applySystemTheme(isLight: boolean) {
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  notifySubscribers();
}

function subscribeToTheme(subscriber: () => void) {
  subscribers.add(subscriber);
  const mediaQuery = window.matchMedia("(prefers-color-scheme: light)");

  function onSystemThemeChange(event: MediaQueryListEvent) {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") return;
    } catch {
      // Continue following the system preference when storage is unavailable.
    }
    applySystemTheme(event.matches);
  }

  function onStorageChange(event: StorageEvent) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    const savedTheme = event.newValue;
    if (savedTheme === "light" || savedTheme === "dark") {
      document.documentElement.dataset.theme = savedTheme;
    } else {
      document.documentElement.dataset.theme = mediaQuery.matches ? "light" : "dark";
    }
    notifySubscribers();
  }

  mediaQuery.addEventListener("change", onSystemThemeChange);
  window.addEventListener("storage", onStorageChange);
  return () => {
    subscribers.delete(subscriber);
    mediaQuery.removeEventListener("change", onSystemThemeChange);
    window.removeEventListener("storage", onStorageChange);
  };
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The selected theme still applies when storage is unavailable.
  }
  notifySubscribers();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  function toggleTheme() {
    setTheme(theme === "light" ? "dark" : "light");
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
