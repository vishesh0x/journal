import { createPortal } from "react-dom";
import { createElement, useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { animate, createAnimatable, onScroll, stagger, utils } from "animejs";
import { ArrowUp } from "lucide-react";
import { useAppearance } from "@/lib/appearance";
import arrowUpAnim from "react-useanimations/lib/arrowUp";
import { AnimatedHost } from "@/components/animated-icon";

const finePointer = () => typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ------------------------------------------------------------------ headline: words rise out of a clip */

export function SplitText({ text, as = "h1", className, delay = 0 }: { text: string; as?: "h1" | "h2" | "p"; className?: string; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  const { motion } = useAppearance();
  const on = motion("anim_hero_text");

  useLayoutEffect(() => {
    const words = ref.current?.querySelectorAll<HTMLElement>("[data-word]");
    if (!on || !words?.length) return;
    // 135%: far enough to stay hidden below the extra room the clip box has for descenders (site.css)
    utils.set(words, { translateY: "135%" });
    const anim = animate(words, { translateY: ["135%", "0%"], duration: 1100, ease: "outExpo", delay: stagger(70, { start: delay }) });
    return () => {
      anim.revert();
    };
  }, [on, text, delay]);

  if (!on) return createElement(as, { className }, text);
  // Words are wrapped here rather than by anime's splitText, which measured every word's position in turn
  // (a forced layout per word). Screen readers get the plain sentence; the moving copy is hidden from them.
  return createElement(
    as,
    { ref, className },
    <span className="visually-hidden">{text}</span>,
    <span aria-hidden="true">
      {text.split(/(\s+)/).map((part, i) =>
        /^\s+$/.test(part) || !part ? (
          part
        ) : (
          <span key={i} style={{ display: "inline-block", overflow: "clip" }}>
            <span data-word="" style={{ display: "inline-block" }}>
              {part}
            </span>
          </span>
        ),
      )}
    </span>,
  );
}

/* ------------------------------------------------------------------ scroll reveal: anything marked data-reveal */

export function RevealManager() {
  const { motion } = useAppearance();
  const on = motion("anim_reveal");

  useEffect(() => {
    if (!on) return;
    const seen = new WeakSet<Element>();
    // The observer's first report on an element says whether it was already on screen when it appeared, without
    // the forced layout a getBoundingClientRect() right after React's DOM changes costs.
    const reported = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const first = !reported.has(el);
          reported.add(el);
          if (!entry.isIntersecting) continue;
          io.unobserve(el);
          const kind = el.getAttribute("data-reveal") || "up";
          el.setAttribute("data-revealed", "");
          if (first) {
            // Already on screen: shown at once and only slid into place, never faded up from nothing,
            // so the first content a reader sees (and the browser measures as the largest paint) is never hidden.
            if (kind !== "fade") {
              animate(el, {
                ...(kind === "scale" ? { scale: [0.97, 1] } : { translateY: [16, 0] }),
                duration: 800,
                ease: "outExpo",
                onComplete: () => {
                  el.style.removeProperty("transform");
                  el.style.removeProperty("scale");
                },
              });
            }
            continue;
          }
          el.style.opacity = "0";
          animate(el, {
            opacity: [0, 1],
            ...(kind === "fade" ? {} : kind === "scale" ? { scale: [0.94, 1] } : { translateY: [32, 0] }),
            duration: 1000,
            delay: i++ * 80,
            ease: "outExpo",
            onComplete: () => {
              el.style.removeProperty("transform");
              el.style.removeProperty("scale");
            },
          });
        }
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

/* ------------------------------------------------------------------ cursor follower + magnetic buttons */

// Where the follower changes. Labelled areas (cards, the featured post) get a large filled disc with a word.
// Links and buttons get a slightly larger, lightly tinted ring that never hides their text. Text fields keep
// the browser's own I-beam, so the follower steps away there. Disabled controls are not targets.
const LABEL_SEL = "[data-cursor]";
const HOT_SEL = "a[href], button:not(:disabled), summary, label[for], select:not(:disabled), [role='button']:not([aria-disabled='true'])";
const TEXT_SEL = "input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='color']), textarea, [contenteditable='true']";
const SCALE = { rest: 1, hot: 1.5, label: 2.75 } as const;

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
    let shown = false;
    let state = "";
    const setState = (next: "rest" | "hot" | "label" | "text", label = "") => {
      const key = next + label;
      if (key === state) return;
      state = key;
      r.classList.toggle("is-hover", next === "hot");
      r.classList.toggle("is-label", next === "label");
      r.classList.toggle("is-text", next === "text");
      d.classList.toggle("is-hidden", next !== "rest");
      r.textContent = next === "label" ? label : "";
      animate(r, { scale: next === "text" ? 0.4 : SCALE[next], duration: 400, ease: "outExpo" });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!shown) {
        // First move: jump to the pointer instead of flying in from a corner.
        ringPos.x(e.clientX, 0).y(e.clientY, 0);
        dotPos.x(e.clientX, 0).y(e.clientY, 0);
        r.classList.add("is-on");
        d.classList.add("is-on");
        shown = true;
        return;
      }
      ringPos.x(e.clientX).y(e.clientY);
      dotPos.x(e.clientX).y(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (!el?.closest) return setState("rest");
      const labelled = el.closest(LABEL_SEL);
      if (labelled) return setState("label", labelled.getAttribute("data-cursor") ?? "");
      if (el.closest(TEXT_SEL)) return setState("text");
      if (el.closest(HOT_SEL)) return setState("hot");
      setState("rest");
    };
    const leave = () => {
      r.classList.remove("is-on");
      d.classList.remove("is-on");
      shown = false;
      setState("rest");
    };
    const down = () => r.classList.add("is-down");
    const up = () => r.classList.remove("is-down");
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerover", over, { passive: true });
    addEventListener("pointerdown", down, { passive: true });
    addEventListener("pointerup", up, { passive: true });
    addEventListener("blur", leave);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerover", over);
      removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      removeEventListener("blur", leave);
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

/**
 * onScroll measures its target once, when it is created. Articles change height afterwards (diagrams render,
 * images and fonts load), so the observer is told to measure again whenever its target resizes.
 */
function keepMeasured(target: Element, observer: { refresh: () => unknown; target: unknown }) {
  let alive = true;
  const measure = () => {
    // anime.js attaches an explicit target on the next frame, and ResizeObserver reports once right away, so wait for
    // the observer to be attached. Late callbacks (fonts.ready, load) can also arrive after the page has been left.
    if (alive && target.isConnected && observer.target) observer.refresh();
  };
  const ro = new ResizeObserver(measure);
  ro.observe(target);
  addEventListener("load", measure);
  document.fonts?.ready.then(measure);
  return () => {
    alive = false;
    ro.disconnect();
    removeEventListener("load", measure);
  };
}

/**
 * Runs `setup` once the page has painted. anime's scroll observers measure the page when created; doing that while
 * React is still committing forced an extra layout. Returns a cleanup that also cancels a setup not yet run.
 */
function afterPaint(setup: () => () => void): () => void {
  let cleanup: (() => void) | undefined;
  let timer = 0;
  const frame = requestAnimationFrame(() => {
    timer = window.setTimeout(() => (cleanup = setup()));
  });
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    cleanup?.();
  };
}

export function ReadingProgress({ target }: { target: RefObject<HTMLElement | null> }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current;
    const host = target.current;
    if (!el || !host) return;
    return afterPaint(() => {
      const observer = onScroll({ target: host, enter: "top top", leave: "bottom bottom", sync: true });
      const anim = animate(el, { scaleX: [0, 1], ease: "linear", autoplay: observer });
      const stop = keepMeasured(host, observer);
      return () => {
        stop();
        anim.revert();
      };
    });
  }, [target]);
  // Portalled to <body>: the page container is briefly transformed by the page transition, and a transformed
  // ancestor would turn this fixed bar into one positioned inside the page.
  return createPortal(<div ref={bar} className="progress-bar" role="presentation" />, document.body);
}

/** Slides the cover image slightly against the scroll. */
export function useParallax(container: RefObject<HTMLElement | null>, enabled: boolean, key?: unknown) {
  useEffect(() => {
    const host = container.current;
    const media = host?.querySelector<HTMLElement>(":scope > img, :scope > svg");
    if (!enabled || !host || !media) return;
    return afterPaint(() => {
      const observer = onScroll({ target: host, enter: "bottom top", leave: "top bottom", sync: true });
      const anim = animate(media, { translateY: ["-3.5%", "3.5%"], ease: "linear", autoplay: observer });
      const stop = keepMeasured(host, observer);
      return () => {
        stop();
        anim.revert();
      };
    });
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
    // no read at mount: pages open at the top, and reading scrollY right after React's commit forced a layout
    const onScroll_ = () => setShow(scrollY > 700);
    addEventListener("scroll", onScroll_, { passive: true });
    return () => removeEventListener("scroll", onScroll_);
  }, []);
  const go = useCallback(() => scrollToTop(motion()), [motion]);
  if (!appearance.back_to_top) return null;
  return (
    <AnimatedHost animation={arrowUpAnim} fallback={ArrowUp} size={22} as={(events, icon) => (
      <button type="button" {...events} className={`to-top${show ? " is-visible" : ""}`} onClick={go} aria-label="Back to top" aria-hidden={show ? undefined : true} tabIndex={show ? 0 : -1}>
        {icon}
      </button>
    )}>
      {null}
    </AnimatedHost>
  );
}
