import { useEffect, useMemo, useRef } from "react";
import { renderMarkdown } from "@/lib/markdown";
import "katex/dist/katex.min.css";
import "@/math.css";
import { useResizing } from "@/lib/use-resizing";
import { useAppearance } from "@/lib/appearance";

let counter = 0;

// Mermaid's colour parser reads hex, so token colours (oklch) are converted through a canvas.
function tokenHex(name: string, fallback: string): string {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!ctx || !raw) return fallback;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  } catch {
    return fallback;
  }
}

/**
 * Renders sanitised Markdown. Fenced ```mermaid blocks are turned into diagrams in the browser;
 * the renderer is loaded only when a post contains one and runs in its strict security mode.
 */
export function MarkdownContent({ markdown, className = "" }: { markdown: string; className?: string }) {
  const resizing = useResizing();
  const html = useMemo(() => renderMarkdown(markdown, resizing), [markdown, resizing]);
  const ref = useRef<HTMLDivElement>(null);
  // Diagrams are redrawn when light/dark or any palette colour changes, so they always match the page.
  const { dark, appearance } = useAppearance();
  const look = [dark, appearance.palette, appearance.light_bg, appearance.light_ink, appearance.light_accent, appearance.dark_bg, appearance.dark_ink, appearance.dark_accent, appearance.font_pack].join("|");

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const sources = Array.from(root.querySelectorAll<HTMLElement>("pre > code.language-mermaid, .mermaid-figure[data-source]"));
    if (sources.length === 0) return;
    let cancelled = false;
    let ready: Promise<(typeof import("mermaid"))["default"]> | null = null;

    // The renderer is a large download, so it is fetched when a diagram is near the screen, not at page load.
    const load = () => {
      ready ??= import("mermaid").then(({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          // dagre is the lightweight default; the ELK engine is a 1.5 MB download this site never needs.
          layout: "dagre",
          theme: "base",
          fontFamily: getComputedStyle(document.documentElement).getPropertyValue("--f-body").trim() || "ui-sans-serif, system-ui, sans-serif",
          themeVariables: {
            background: tokenHex("--color-paper-2", "#ffffff"),
            primaryColor: tokenHex("--color-tile-a", "#e9c0e9"),
            primaryTextColor: tokenHex("--color-tile-a-ink", "#000000"),
            primaryBorderColor: tokenHex("--color-ink", "#20294c"),
            secondaryColor: tokenHex("--color-paper-3", "#e5e7ee"),
            tertiaryColor: tokenHex("--color-paper-2", "#ffffff"),
            lineColor: tokenHex("--color-ink", "#20294c"),
            textColor: tokenHex("--color-ink", "#20294c"),
            mainBkg: tokenHex("--color-tile-a", "#e9c0e9"),
            nodeBorder: tokenHex("--color-ink", "#20294c"),
            clusterBkg: tokenHex("--color-paper-3", "#e5e7ee"),
            clusterBorder: tokenHex("--color-ink", "#20294c"),
            edgeLabelBackground: tokenHex("--color-paper-2", "#ffffff"),
            noteBkgColor: tokenHex("--color-tile-c", "#d6a337"),
            noteTextColor: tokenHex("--color-tile-c-ink", "#000000"),
          },
        });
        return mermaid;
      });
      return ready;
    };

    const draw = async (node: HTMLElement) => {
      const mermaid = await load();
      if (cancelled) return;
      const isFigure = node.classList.contains("mermaid-figure");
      const source = isFigure ? decodeURIComponent(node.dataset.source ?? "") : (node.textContent ?? "");
      const holder = isFigure ? node : node.parentElement;
      if (!holder) return;
      try {
        const { svg } = await mermaid.render(`mmd-${++counter}`, source);
        if (cancelled) return;
        const figure = isFigure ? node : document.createElement("div");
        figure.className = "mermaid-figure";
        figure.setAttribute("data-source", encodeURIComponent(source));
        figure.setAttribute("role", "img");
        figure.setAttribute("aria-label", "Diagram");
        figure.innerHTML = svg;
        // never shrink below 75% of its drawn size (labels stay readable on phones); wider diagrams scroll in the figure
        const drawn = figure.querySelector("svg");
        const natural = drawn?.viewBox.baseVal?.width;
        if (drawn && natural) drawn.style.minWidth = `${Math.round(natural * 0.75)}px`;
        if (!isFigure) holder.replaceWith(figure);
      } catch {
        if (cancelled) return;
        holder.classList.add("mermaid-error");
        holder.setAttribute("data-note", "This diagram has a syntax error.");
      }
    };

    // Drawn one at a time so several diagrams never block the page together.
    let queue: Promise<void> = Promise.resolve();
    // Watch the box that is actually laid out (the <pre> placeholder, or the figure), not the <code> inside it:
    // the placeholder hides its source text, and an element with no box never reports as visible.
    const watched = new Map<Element, HTMLElement>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          const node = watched.get(entry.target);
          if (node) queue = queue.then(() => draw(node));
        }
      },
      { rootMargin: "600px 0px" },
    );
    sources.forEach((node) => {
      const box = node.classList.contains("mermaid-figure") ? node : (node.parentElement ?? node);
      watched.set(box, node);
      observer.observe(box);
    });

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [html, look]);

  // Boxes that scroll sideways must be reachable with the keyboard. Drawing a diagram changes the height, so this reruns.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const ro = new ResizeObserver(() => {
      for (const box of root.querySelectorAll<HTMLElement>("pre, pre > code, table, .mermaid-figure, .katex-display")) {
        if (box.scrollWidth > box.clientWidth + 1 && getComputedStyle(box).overflowX === "auto") box.tabIndex = 0;
        else box.removeAttribute("tabindex");
      }
    });
    ro.observe(root);
    return () => ro.disconnect();
  }, [html]);

  return <div ref={ref} className={`prose-journal ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
