import { useEffect, useId, useRef } from "react";
import { useAppearance } from "@/lib/appearance";

export type BlotMood = "look" | "sleepy" | "hide" | "worry";

const PEEK = "M10 200C6 152 20 124 30 96C42 40 78 14 122 14C172 14 204 46 212 98C218 132 236 152 230 200Z";
const WHOLE =
  "M120 12C172 10 208 44 212 92C216 126 236 138 226 160C218 178 198 166 190 172C180 180 184 196 170 196C158 196 160 178 148 176C132 174 128 190 112 188C98 186 100 172 86 172C70 172 66 186 50 180C36 174 44 160 30 152C8 140 20 118 26 96C36 44 72 14 120 12Z";
const EYES = [92, 152];

/**
 * Blot, the ink blot that lives on this site. Purely decorative, so it is hidden from screen readers.
 * Its eyes follow the pointer, and the focused control for people using a keyboard.
 */
export function Blot({ mood = "look", whole = false, className = "" }: { mood?: BlotMood; whole?: boolean; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const id = useId();
  const { motion } = useAppearance();
  const alive = motion("anim_hover");

  useEffect(() => {
    const svg = ref.current;
    if (!svg || !alive) return;
    const pupils = svg.querySelectorAll<SVGGElement>(".blot-pupil");
    let frame = 0;
    const lookAt = (x: number, y: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = svg.getBoundingClientRect();
        const dx = x - (box.left + box.width / 2);
        const dy = y - (box.top + box.height * 0.46);
        const far = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, far / 160);
        pupils.forEach((p) => (p.style.transform = `translate(${(dx / far) * 9 * reach}px, ${(dy / far) * 11 * reach}px)`));
      });
    };
    const onMove = (e: PointerEvent) => lookAt(e.clientX, e.clientY);
    const onFocus = (e: FocusEvent) => {
      const box = (e.target as Element | null)?.getBoundingClientRect?.();
      if (box) lookAt(box.left + box.width / 2, box.top + box.height / 2);
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", onMove);
      removeEventListener("focusin", onFocus);
    };
  }, [alive]);

  return (
    <svg ref={ref} viewBox="0 0 240 200" className={`blot blot-${mood} ${className}`} data-alive={alive || undefined} aria-hidden="true" focusable="false">
      <path className="blot-body" d={whole ? WHOLE : PEEK} />
      <circle className="blot-body" cx="206" cy="24" r="8" />
      <circle className="blot-body" cx="224" cy="48" r="4" />
      <circle className="blot-body" cx="30" cy="42" r="5" />
      {EYES.map((x, i) => (
        <g key={x}>
          <clipPath id={`${id}${i}`}>
            <ellipse cx={x} cy="92" rx="22" ry="26" />
          </clipPath>
          <g clipPath={`url(#${id}${i})`}>
            <ellipse className="blot-white" cx={x} cy="92" rx="22" ry="26" />
            <g className="blot-pupil">
              <circle className="blot-ink" cx={x} cy="94" r="12" />
              <circle className="blot-white" cx={x + 4} cy="89" r="3.5" />
            </g>
            <rect className="blot-lid" x={x - 24} y="64" width="48" height="56" />
          </g>
        </g>
      ))}
      {mood === "worry" ? (
        <g className="blot-line">
          <path d="M70 56Q84 44 104 52" />
          <path d="M174 56Q160 44 140 52" />
          <path d="M94 142Q104 130 113 140T132 140T150 142" />
        </g>
      ) : null}
      {mood === "hide" ? <path className="blot-line" d="M110 140Q122 148 134 140" /> : null}
    </svg>
  );
}
