import { createElement, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { animate, createAnimatable, onScroll, splitText, stagger, utils } from "animejs";
import { ArrowUp, Sparkles } from "lucide-react";
import { useAppearance } from "@/lib/appearance";

const finePointer = () => typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ------------------------------------------------------------------ headline: words rise out of a clip */

export function SplitText({ text, as = "h1", className, delay = 0 }: { text: string; as?: "h1" | "h2" | "p"; className?: string; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  const { motion } = useAppearance();
  const on = motion("anim_hero_text");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const split = splitText(el, { words: { wrap: "clip" } });
    utils.set(split.words, { translateY: "112%" });
    const anim = animate(split.words, { translateY: ["112%", "0%"], duration: 1100, ease: "outExpo", delay: stagger(70, { start: delay }) });
    return () => {
      anim.revert();
      split.revert();
    };
  }, [on, text, delay]);

  // keyed by text: splitText rewrites the DOM, so a new string must mount a fresh element rather than patch the old one
  return createElement(as, { ref, className, key: text }, text);
}

/* ------------------------------------------------------------------ scroll reveal: anything marked data-reveal */

export function RevealManager() {
  const { motion } = useAppearance();
  const on = motion("anim_reveal");

  useEffect(() => {
    if (!on) return;
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        const hits = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
        hits.forEach((el, i) => {
          io.unobserve(el);
          const kind = el.getAttribute("data-reveal") || "up";
          el.style.opacity = "0";
          el.setAttribute("data-revealed", "");
          animate(el, {
            opacity: [0, 1],
            ...(kind === "fade" ? {} : kind === "scale" ? { scale: [0.94, 1] } : { translateY: [32, 0] }),
            duration: 1000,
            delay: i * 80,
            ease: "outExpo",
            onComplete: () => {
              el.style.removeProperty("transform");
              el.style.removeProperty("scale");
            },
          });
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );
    const scan = () => {
      document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    };
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    scan();
    // safety net: never leave content invisible if an observer misfires
    const net = window.setInterval(() => {
      document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0 && !seen.has(el)) {
          seen.add(el);
          io.observe(el);
        }
      });
    }, 1500);
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
      clearInterval(net);
    };
  }, [on]);

  return null;
}

/* ------------------------------------------------------------------ ticker: loops forever, speeds up when you scroll */

export function Marquee({ children, speed = 55 }: { children: ReactNode; speed?: number }) {
  const { motion } = useAppearance();
  const on = motion("anim_ticker");
  const track = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!on || !track.current || !group.current) return;
    const el = track.current;
    let anim: ReturnType<typeof animate> | null = null;
    let raf = 0;
    let lastY = scrollY;
    let boost = 0;

    const build = () => {
      anim?.revert();
      const w = group.current!.getBoundingClientRect().width;
      if (!w) return;
      anim = animate(el, { translateX: [0, -w], duration: (w / speed) * 1000, ease: "linear", loop: true });
    };
    const tick = () => {
      const dy = Math.abs(scrollY - lastY);
      lastY = scrollY;
      boost += (Math.min(dy * 0.35, 7) - boost) * 0.12;
      if (anim) anim.speed = 1 + boost;
      raf = requestAnimationFrame(tick);
    };
    build();
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(build);
    ro.observe(group.current);
    const pause = () => anim?.pause();
    const play = () => anim?.play();
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", play);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", play);
      anim?.revert();
    };
  }, [on, speed, children]);

  return (
    <div className={`ticker${on ? "" : " is-static"}`}>
      <div className="ticker-track" ref={track}>
        <div className="ticker-group" ref={group}>
          {children}
        </div>
        {on ? (
          <div className="ticker-group" aria-hidden="true">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function TickerSep() {
  return <Sparkles className="sep" size={22} strokeWidth={1.5} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ cursor follower + magnetic buttons */

export function Cursor() {
  const { motion } = useAppearance();
  const on = motion("anim_cursor") && finePointer();
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on || !ring.current || !dot.current) return;
    const r = ring.current;
    const d = dot.current;
    const ringPos = createAnimatable(r, { x: 500, y: 500, ease: "out(3)" });
    const dotPos = createAnimatable(d, { x: 80, y: 80, ease: "out(2)" });
    const move = (e: PointerEvent) => {
      r.classList.add("is-on");
      d.classList.add("is-on");
      ringPos.x(e.clientX).y(e.clientY);
      dotPos.x(e.clientX).y(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.("a, button, [data-cursor], input, textarea, select, summary");
      const hot = Boolean(t);
      r.classList.toggle("is-hover", hot);
      d.classList.toggle("is-hover", hot);
      const label = t?.getAttribute?.("data-cursor") ?? "";
      r.textContent = label;
      animate(r, { scale: hot ? (label ? 1.9 : 1.5) : 1, duration: 400, ease: "outExpo" });
    };
    const leave = () => {
      r.classList.remove("is-on");
      d.classList.remove("is-on");
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      ringPos.revert();
      dotPos.revert();
    };
  }, [on]);

  if (!on) return null;
  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true" />
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}

/** Buttons and round icon links lean toward the pointer. One delegated listener, one lightweight animatable each. */
export function MagneticFx() {
  const { motion } = useAppearance();
  const on = motion("anim_hover") && finePointer();

  useEffect(() => {
    if (!on) return;
    const SEL = ".btn, .btn-ghost, .social-btn, .nav-icon, .to-top";
    const pool = new WeakMap<Element, ReturnType<typeof createAnimatable>>();
    let current: HTMLElement | null = null;
    const get = (el: HTMLElement) => {
      let a = pool.get(el);
      if (!a) {
        a = createAnimatable(el, { x: 450, y: 450, ease: "out(3)" });
        pool.set(el, a);
      }
      return a;
    };
    const release = () => {
      if (current) get(current).x(0).y(0);
      current = null;
    };
    const move = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(SEL) as HTMLElement | null;
      if (el !== current) release();
      if (!el) return;
      current = el;
      const b = el.getBoundingClientRect();
      get(el)
        .x((e.clientX - (b.left + b.width / 2)) * 0.28)
        .y((e.clientY - (b.top + b.height / 2)) * 0.28);
    };
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", release);
    return () => {
      removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", release);
    };
  }, [on]);

  return null;
}

/* ------------------------------------------------------------------ reading progress, parallax, counters */

export function ReadingProgress({ target }: { target: RefObject<HTMLElement | null> }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!bar.current || !target.current) return;
    const anim = animate(bar.current, {
      scaleX: [0, 1],
      ease: "linear",
      autoplay: onScroll({ target: target.current, enter: "top top", leave: "bottom bottom", sync: true }),
    });
    return () => {
      anim.revert();
    };
  }, [target]);
  return <div ref={bar} className="progress-bar" role="presentation" />;
}

/** Slides the cover image slightly against the scroll. */
export function useParallax(container: RefObject<HTMLElement | null>, enabled: boolean, key?: unknown) {
  useEffect(() => {
    const host = container.current;
    const media = host?.querySelector<HTMLElement>(":scope > img, :scope > svg");
    if (!enabled || !host || !media) return;
    const anim = animate(media, {
      translateY: ["-3.5%", "3.5%"],
      ease: "linear",
      autoplay: onScroll({ target: host, enter: "bottom top", leave: "top bottom", sync: true }),
    });
    return () => {
      anim.revert();
    };
  }, [container, enabled, key]);
}

/** A number that counts up to its value when it first appears. */
export function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { motion } = useAppearance();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motion()) {
      el.textContent = String(value);
      return;
    }
    const o = { n: 0 };
    const anim = animate(o, {
      n: value,
      duration: 1200,
      ease: "outExpo",
      onUpdate: () => {
        el.textContent = String(Math.round(o.n));
      },
    });
    return () => {
      anim.revert();
    };
  }, [value, motion]);
  return <span ref={ref}>{value}</span>;
}

/* ------------------------------------------------------------------ back to top */

export function scrollToTop(smooth: boolean) {
  if (!smooth) {
    scrollTo(0, 0);
    return;
  }
  const o = { y: scrollY };
  animate(o, { y: 0, duration: Math.min(1400, 400 + scrollY * 0.25), ease: "inOutExpo", onUpdate: () => scrollTo(0, o.y) });
}

export function BackToTop() {
  const { appearance, motion } = useAppearance();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll_ = () => setShow(scrollY > 700);
    onScroll_();
    addEventListener("scroll", onScroll_, { passive: true });
    return () => removeEventListener("scroll", onScroll_);
  }, []);
  const go = useCallback(() => scrollToTop(motion()), [motion]);
  if (!appearance.back_to_top) return null;
  return (
    <button type="button" className={`to-top${show ? " is-visible" : ""}`} onClick={go} aria-label="Back to top" tabIndex={show ? 0 : -1}>
      <ArrowUp size={20} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
