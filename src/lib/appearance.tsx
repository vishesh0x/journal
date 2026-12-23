import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { DEFAULT_APPEARANCE, normalizeAppearance, resolveColors, type Appearance, type Mode } from "@shared/appearance";
import { api, type SiteSettings } from "./api";

/* ------------------------------------------------------------------ colour helpers */

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG contrast ratio between two #rrggbb colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const BONE = "#ffffff";
const SOOT = "#14181b";

/** White text on the accent when that reads at 4.5:1, otherwise coal. */
export function onAccent(hex: string): string {
  return contrastRatio(BONE, hex) >= 4.5 ? BONE : SOOT;
}

function modeVars(m: Mode): string {
  return `--c-bg:${m.bg};--c-ink:${m.ink};--c-accent:${m.accent};--c-on-accent:${onAccent(m.accent)};`;
}

/** The CSS that makes a given Appearance real. Written into <style id="journal-appearance">. */
export function buildAppearanceCss(a: Appearance): string {
  const { light, dark } = resolveColors(a);
  // :root:root outranks the unlayered first-paint fallback in tokens.css, whatever the order of the style tags
  return `:root:root,.force-light{${modeVars(light)}}:root:root.dark,.force-dark{${modeVars(dark)}}`;
}

function attrsFor(a: Appearance, motion: boolean): Record<string, string> {
  return {
    "data-palette": a.palette,
    "data-font": a.font_pack,
    "data-radius": a.radius,
    "data-nav": a.nav_style,
    "data-grain": a.grain ? "on" : "off",
    // only the reveal CSS reads this, so it follows the reveal switch too: otherwise content waited for a reveal that never ran
    "data-motion": motion && a.anim_reveal ? "on" : "off",
  };
}

function writeAppearance(a: Appearance, motion: boolean) {
  let style = document.getElementById("journal-appearance") as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = "journal-appearance";
    document.head.appendChild(style);
  }
  const css = buildAppearanceCss(a);
  if (style.textContent !== css) style.textContent = css;
  const attrs = attrsFor(a, motion);
  for (const [k, v] of Object.entries(attrs)) document.documentElement.setAttribute(k, v);
  return { css, attrs };
}

/** Used by the dashboard to preview unsaved choices on the live page. Never touches light/dark. */
export function previewAppearance(a: Appearance) {
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  writeAppearance(a, a.animations && !reduced);
}

/* ------------------------------------------------------------------ context */

type Ctx = {
  settings: SiteSettings | undefined;
  /** The public settings could not be loaded (and none are cached). */
  settingsFailed: boolean;
  refetchSettings: () => void;
  appearance: Appearance;
  dark: boolean;
  toggleTheme: () => void;
  /** Is a motion feature on? Respects the master switch, the feature's own switch and prefers-reduced-motion. */
  motion: (feature?: keyof Appearance) => boolean;
  /** Re-apply what is saved (the dashboard calls this after previewing). */
  reapply: () => void;
};

const AppearanceContext = createContext<Ctx | null>(null);

export function useAppearance(): Ctx {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error("useAppearance must be used inside <AppearanceProvider>");
  return ctx;
}

const THEME_KEY = "journal-theme";

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { data: settings, isError: settingsError, refetch: refetchSettings } = useQuery({
    queryKey: ["settings", "public"],
    queryFn: () => api.get<SiteSettings>("/settings"),
  });

  const appearance = useMemo(() => normalizeAppearance(settings?.appearance ?? DEFAULT_APPEARANCE, false), [settings?.appearance]);
  const mode = settings?.theme_mode ?? "system";
  // The owner and the sign-in page always get the switch, even when visitors do not.
  const privileged = pathname.startsWith("/dashboard") || pathname.startsWith("/auth");
  const honourVisitor = appearance.theme_toggle || privileged;

  const [reduced, setReduced] = useState(() => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [systemDark, setSystemDark] = useState(() => typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)");
    const sd = matchMedia("(prefers-color-scheme: dark)");
    const a = () => setReduced(rm.matches);
    const b = () => setSystemDark(sd.matches);
    rm.addEventListener("change", a);
    sd.addEventListener("change", b);
    return () => {
      rm.removeEventListener("change", a);
      sd.removeEventListener("change", b);
    };
  }, []);

  const motionMaster = appearance.animations && !reduced;

  const apply = useCallback(() => {
    if (!settings) return;
    const { css, attrs } = writeAppearance(appearance, motionMaster);
    try {
      localStorage.setItem("journal-appearance", JSON.stringify({ v: 1, css, attrs, toggle: appearance.theme_toggle, mode }));
    } catch {
      /* private mode: the next visit just paints once with defaults */
    }
  }, [settings, appearance, motionMaster, mode]);

  useEffect(apply, [apply]);

  // light / dark: visitor's own choice (if allowed) > owner's default > device
  useEffect(() => {
    if (!settings) return;
    let stored: string | null = null;
    try {
      stored = honourVisitor ? localStorage.getItem(THEME_KEY) : null;
    } catch {
      /* ignore */
    }
    const next = stored ? stored === "dark" : mode === "system" ? systemDark : mode === "dark";
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  }, [settings, honourVisitor, mode, systemDark]);

  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }, []);

  const motion = useCallback(
    (feature?: keyof Appearance) => motionMaster && (feature ? Boolean(appearance[feature]) : true),
    [motionMaster, appearance],
  );

  const value = useMemo<Ctx>(() => ({ settings, settingsFailed: settingsError && !settings, refetchSettings: () => void refetchSettings(), appearance, dark, toggleTheme, motion, reapply: apply }), [settings, settingsError, refetchSettings, appearance, dark, toggleTheme, motion, apply]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}
