import { Moon, Sun } from "@/components/ui-icons";
import sunAnim from "react-useanimations/lib/sun";
import moonAnim from "react-useanimations/lib/moon";
import { AnimatedHost } from "@/components/animated-icon";
import { useAppearance } from "@/lib/appearance";

/** Light/dark switch. Hidden site-wide when the owner turns "Light / dark switch" off in Appearance. */
export function ThemeToggle({ always = false }: { always?: boolean }) {
  const { dark, toggleTheme, appearance } = useAppearance();
  if (!always && !appearance.theme_toggle) return null;
  return (
    // keyed by theme, so the new icon mounts fresh and plays on hover
    <AnimatedHost
      key={dark ? "sun" : "moon"}
      animation={dark ? sunAnim : moonAnim}
      fallback={dark ? Sun : Moon}
      size={20}
      as={(events, icon) => (
        <button
          type="button"
          {...events}
          onClick={toggleTheme}
          aria-pressed={dark}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          title={dark ? "Light theme" : "Dark theme"}
          className="nav-icon"
        >
          <span style={{ display: "grid", placeItems: "center" }}>{icon}</span>
        </button>
      )}
    >
      {null}
    </AnimatedHost>
  );
}
