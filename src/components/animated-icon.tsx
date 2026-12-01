import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import UseAnimations from "react-useanimations";
import { useAppearance } from "@/lib/appearance";

type AnimationData = Parameters<typeof UseAnimations>[0]["animation"];
type Interaction = Parameters<typeof UseAnimations>[0]["interaction"];

type Props = {
  animation: AnimationData;
  /** Static icon shown when the owner has switched hover motion off in Appearance. */
  fallback: LucideIcon;
  size?: number;
  /** For toggle icons (menu, plus/x): the end state is shown while true. */
  active?: boolean;
  interaction?: Interaction;
  className?: string;
};

/**
 * An animated useAnimations icon that follows the site's motion settings: with "hover motion" off it is the
 * plain lucide icon, and with reduced motion preferred the library keeps it still. Decorative by default.
 */
export function AnimatedIcon({ animation, fallback: Fallback, size = 18, active, interaction, className }: Props) {
  const { motion } = useAppearance();
  if (!motion("anim_hover")) return <Fallback size={size} strokeWidth={2} aria-hidden="true" className={className} />;
  return <UseAnimations animation={animation} size={size} active={active} interaction={interaction} className={`ua-icon ${className ?? ""}`} />;
}

/**
 * A link or button whose whole surface plays the icon's hover animation, not just the icon itself.
 * `children` is the element's text; `as` renders the host element around the icon.
 */
export function AnimatedHost({
  animation,
  fallback: Fallback,
  size = 16,
  as,
  children,
}: {
  animation: AnimationData;
  fallback: LucideIcon;
  size?: number;
  as: (events: Record<string, unknown>, icon: ReactNode, label: ReactNode) => ReactNode;
  children: ReactNode;
}) {
  const { motion } = useAppearance();
  if (!motion("anim_hover")) return <>{as({}, <Fallback size={size} aria-hidden="true" />, children)}</>;
  return (
    <UseAnimations
      animation={animation}
      size={size}
      className="ua-icon"
      render={(eventProps, animationProps) => <>{as(eventProps, <span {...animationProps} />, children)}</>}
    />
  );
}
