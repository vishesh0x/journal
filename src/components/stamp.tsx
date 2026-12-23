import type { ReactNode } from "react";

/** A perforated paper stamp around any picture. */
export function Stamp({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`stamp ${className}`}>
      <span className="stamp-paper">
        <span className="stamp-face">{children}</span>
      </span>
    </span>
  );
}

/** The cancellation mark: a post's real publish date. The date is always written out in text nearby, so this is decorative. */
export function Postmark({ date, className = "" }: { date: string | null | undefined; className?: string }) {
  if (!date) return null;
  const d = new Date(date);
  return (
    <svg className={`postmark ${className}`} viewBox="0 0 260 110" aria-hidden="true" focusable="false">
      <circle cx="55" cy="55" r="50" />
      <circle cx="55" cy="55" r="38" strokeDasharray="3 4" />
      <text x="55" y="52" textAnchor="middle">
        {d.getDate()} {d.toLocaleDateString("en-US", { month: "short" })}
      </text>
      <text x="55" y="71" textAnchor="middle">
        {d.getFullYear()}
      </text>
      {[22, 38, 54, 70, 86].map((y) => (
        <path key={y} d={`M112 ${y}q12 -9 24 0t24 0t24 0t24 0t24 0t24 0`} />
      ))}
    </svg>
  );
}
