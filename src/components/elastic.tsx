import { createElement, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAppearance } from "@/lib/appearance";
import { HUES, hueOf } from "@/lib/hues";
import { bestBreak, canStretch, characters, place, type Glyph, type Ink, type Placed, type Row, type Widths } from "@/lib/elastic";

const measured = new Map<string, Widths>();

/**
 * Type that fills its box. Every line is stretched to both edges, letter by letter, using the font's own width axis
 * first and plain scaling for the rest. The box's size comes from CSS. Text that cannot be stretched is set as an ordinary heading.
 * Screen readers get the plain sentence.
 *   stripes: each line sits on its own colour, out to the edges of the window, and its letters lean gently to the pointer.
 */
export function Elastic({ text, as = "span", className = "", stripes = false }: { text: string; as?: "h1" | "h2" | "p" | "span"; className?: string; stripes?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const { motion, appearance } = useAppearance();
  const alive = stripes && motion("anim_hero_text");
  const smooth = motion();
  const chars = useMemo(() => characters(text.trim().replace(/\s+/g, " ").toLocaleUpperCase()), [text]);

  const [squashed, setSquashed] = useState(false);
  const plain = squashed || !canStretch(text);

  useEffect(() => {
    const root = svg.current;
    if (!root || !chars.length) return;
    const els = [...root.querySelectorAll<SVGTextElement>("text")];
    const rects = [...root.querySelectorAll<SVGRectElement>("rect")];
    const words = chars.join("").split(" ").map((w) => characters(w).length);
    const pull = { x: 0, y: 0, force: 0 };
    const aim = { x: 0, y: 0, force: 0 };
    let size = { w: 0, h: 0 };
    let widths: Widths[] = [];
    let inks: Ink[] = [];
    let cap = 70;
    let now: { glyphs: Placed[]; rows: Row[] } | null = null;
    let frame = 0;
    let last = 0;
    let gone = false;
    let loaded = false;

    const measure = () => {
      const style = getComputedStyle(root);
      const face = `${style.fontWeight} 100px ${style.fontFamily}`;
      widths = chars.map((ch, i) => {
        const key = face + ch;
        let w = measured.get(key);
        if (!w) {
          w = [75, 100, 125].map((wd) => {
            els[i].style.fontStretch = `${wd}%`;
            return ch === " " ? 26 : els[i].getComputedTextLength() || 60;
          }) as unknown as Widths;
          measured.set(key, w);
        }
        return w;
      });
      const ctx = document.createElement("canvas").getContext("2d");
      if (ctx) {
        ctx.font = face;
        cap = ctx.measureText("H").actualBoundingBoxAscent || 70;
        inks = chars.map((ch) => {
          const m = ctx.measureText(ch);
          return { left: -m.actualBoundingBoxLeft, right: m.width - m.actualBoundingBoxRight, drop: m.actualBoundingBoxDescent, fit: /\p{Extended_Pictographic}/u.test(ch) ? cap / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) : undefined };
        });
      }
    };

    const goal = () => {
      const lines = bestBreak(words, size.w, size.h);
      let word = 0;
      const glyphs: Glyph[] = chars.map((ch, i) => ({ line: lines[ch === " " ? word++ : word], w: widths[i], space: ch === " ", ink: inks[i] }));
      // a space at the end of a line takes no room
      glyphs.forEach((g, i) => {
        if (g.space && glyphs[i + 1].line !== g.line) g.w = [0.01, 0.01, 0.01];
      });
      const row = size.h / (lines.at(-1)! + 1);
      return place(glyphs, size.w, size.h, cap, pull, 0, Math.min(stripes ? 18 : 7, row * 0.09));
    };

    const draw = () => {
      now!.glyphs.forEach((g, i) => {
        els[i].setAttribute("transform", `matrix(${g.sx.toFixed(3)} 0 0 ${g.sy.toFixed(3)} ${g.x.toFixed(1)} ${g.y.toFixed(1)})`);
        els[i].style.fontStretch = `${g.wd.toFixed(1)}%`;
      });
      if (!stripes) return;
      rects.forEach((r, i) => {
        const row = now!.rows[i];
        r.setAttribute("y", String(row ? row.y - 0.5 : 0));
        r.setAttribute("height", String(row ? row.h + 1 : 0));
      });
      const middle = (y: number) => now!.rows.findIndex((r) => y > r.y && y <= r.y + r.h + 1);
      now!.glyphs.forEach((g, i) => (els[i].style.fill = `var(--on-${HUES[Math.max(0, middle(g.y)) % HUES.length]})`));
    };

    const tick = (t: number) => {
      const dt = Math.min(50, t - (last || t - 16));
      last = t;
      const k = smooth ? 1 - Math.exp(-dt / 70) : 1;
      let rest = 0;
      const ease = <T extends object>(from: T, to: T) => {
        for (const key of Object.keys(to) as (keyof T)[]) {
          const d = (to[key] as number) - (from[key] as number);
          rest = Math.max(rest, Math.abs(d));
          (from[key] as number) += d * k;
        }
      };
      ease(pull, aim);
      const next = goal();
      // one very long word in a narrow box: a smaller heading that wraps can still be read, this could not
      if (next.glyphs.some((g, i) => chars[i] !== " " && g.sx < 0.2)) return setSquashed(true);
      if (!now || now.glyphs.length !== next.glyphs.length || !smooth) now = next;
      else {
        now.glyphs.forEach((g, i) => ease(g, next.glyphs[i]));
        now.rows = next.rows.map((r, i) => now!.rows[i] ?? r);
        now.rows.forEach((r, i) => ease(r, next.rows[i]));
      }
      draw();
      frame = rest > 0.05 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (gone || frame || !widths.length || !size.w || !size.h) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    const ro = new ResizeObserver(([e]) => {
      size = { w: e.contentRect.width, h: e.contentRect.height };
      ready();
    });
    // waits for the font and for a visible box: inside a closed menu every width reads as 0
    const ready = () => {
      if (gone || !loaded || !size.w) return;
      if (!widths.length) measure();
      wake();
    };
    ro.observe(root);

    // Hidden until its font is here, because widths measured in a stand-in font are wrong. After 1.5s it draws anyway.
    const late = window.setTimeout(() => {
      loaded = true;
      ready();
    }, 1500);
    const style = getComputedStyle(root);
    void document.fonts
      .load(`${style.fontWeight} 100px ${style.fontFamily}`)
      .catch(() => undefined)
      .then(() => {
        clearTimeout(late);
        if (loaded) measured.clear();
        loaded = true;
        widths = [];
        ready();
      });

    const zone = root.parentElement as HTMLElement;
    const onMove = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      Object.assign(aim, { x: e.clientX - box.left, y: e.clientY - box.top, force: 1 });
      if (pull.force < 0.05) Object.assign(pull, { x: aim.x, y: aim.y });
      wake();
    };
    const onLeave = () => {
      aim.force = 0;
      wake();
    };
    if (alive) {
      zone.addEventListener("pointermove", onMove, { passive: true });
      zone.addEventListener("pointerleave", onLeave);
      zone.addEventListener("pointercancel", onLeave);
    }
    return () => {
      gone = true;
      clearTimeout(late);
      cancelAnimationFrame(frame);
      ro.disconnect();
      zone.removeEventListener("pointermove", onMove);
      zone.removeEventListener("pointerleave", onLeave);
      zone.removeEventListener("pointercancel", onLeave);
    };
  }, [chars, alive, smooth, stripes, plain, appearance.font_pack]);

  if (plain) return createElement(as, { className: `elastic-plain ${stripes ? `hue-${HUES[0]} ` : ""}${className}`, dir: "auto" }, text);
  return createElement(
    as,
    { className: `elastic ${className}`, style: { "--len": chars.length } },
    <span className="visually-hidden">{text}</span>,
    <svg ref={svg} aria-hidden="true" focusable="false">
      {stripes ? HUES.concat(HUES as never).slice(0, 9).map((hue, i) => <rect key={i} x="-3000" width="9000" height="0" style={{ fill: `var(--pop-${hue})` }} />) : null}
      {chars.map((ch, i) => (
        <text key={i}>{ch}</text>
      ))}
    </svg>,
  );
}

/** The top of a page: its title, elastic, on a full-width band of colour. */
export function Banner({ text, hue = hueOf(text), children }: { text: string; hue?: (typeof HUES)[number]; children?: ReactNode }) {
  return (
    <header className={`banner hue-${hue}`}>
      <div className="container">
        <Elastic key={text} as="h1" className="banner-title" text={text} />
        {children ? <div className="banner-foot">{children}</div> : null}
      </div>
    </header>
  );
}
