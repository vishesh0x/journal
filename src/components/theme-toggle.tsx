import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { Moon, Sun } from "lucide-react";
import { useAppearance } from "@/lib/appearance";

/** Light/dark switch. Hidden site-wide when the owner turns "Light / dark switch" off in Appearance. */
export function ThemeToggle({ always = false }: { always?: boolean }) {
  const { dark, toggleTheme, appearance, motion } = useAppearance();
  const icon = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (icon.current && motion("anim_hover")) {
      animate(icon.current, { rotate: [-90, 0], scale: [0.5, 1], opacity: [0, 1], duration: 520, ease: "outBack" });
    }
  }, [dark]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!always && !appearance.theme_toggle) return null;
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
      className="nav-btn nav-icon"
    >
      <span ref={icon} style={{ display: "grid", placeItems: "center" }}>
        {dark ? <Sun size={18} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={18} strokeWidth={1.75} aria-hidden="true" />}
      </span>
    </button>
  );
}
