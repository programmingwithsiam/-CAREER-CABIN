"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "@/context/ThemeContext";
import BilingualText from "@/components/ui/BilingualText";

const subscribeToHydration = () => () => undefined;
const getHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot
  );
  const isLight = hydrated && theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? "গাঢ় থিমে যাও (Switch to dark mode)" : "হালকা থিমে যাও (Switch to light mode)"}
      title={isLight ? "গাঢ় থিম / Dark mode" : "হালকা থিম / Light mode"}
      aria-pressed={isLight}
      className={`inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-sm ${
        compact ? "h-11 w-11" : "min-h-11 gap-2 px-3 py-1"
      } bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-elevated)]`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]">
        {isLight ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
          </>
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.4 8.4 0 1 0 20.2 15.1Z" />
        )}
      </svg>
      {!compact && (
        <BilingualText
          bn={isLight ? "হালকা থিম" : "গাঢ় থিম"}
          en={isLight ? "Light mode" : "Dark mode"}
          className="text-left"
        />
      )}
    </button>
  );
}
