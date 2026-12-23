import { useEffect, useMemo, useState, type Ref } from "react";
import { MarkdownContent } from "@/components/markdown-content";
import { extractToc, type TocItem } from "@/lib/markdown";
import { useResizing } from "@/lib/use-resizing";

/** Highlights the heading you are reading in the contents list. */
function useActiveHeading(ids: string[], key: string) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!ids.length) return;
    const heads = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!heads.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -65% 0px" },
    );
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [ids.join("|"), key]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

function TocList({ toc, active }: { toc: TocItem[]; active: string | null }) {
  return (
    <ol>
      {toc.map((item) => (
        <li key={item.id} className={item.depth === 3 ? "d3" : ""}>
          <a href={`#${item.id}`} aria-current={active === item.id ? "true" : undefined}>
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Long text, used by posts and by pages: the words on the left, a contents list on the right (above the text on small screens). */
export function ReadingLayout({ markdown, contents = true, ref }: { markdown: string; contents?: boolean; ref?: Ref<HTMLDivElement> }) {
  // same resizing flag as MarkdownContent, so both read the one cached render
  const resizing = useResizing();
  const toc = useMemo(() => extractToc(markdown, resizing), [markdown, resizing]);
  const showToc = contents && toc.length > 2;
  const active = useActiveHeading(showToc ? toc.map((t) => t.id) : [], markdown);
  return (
    <div ref={ref} className={`post-layout${showToc ? " has-toc" : ""}`}>
      {showToc ? (
        <aside className="toc" aria-label="Contents">
          <p className="toc-title">Contents</p>
          <TocList toc={toc} active={active} />
        </aside>
      ) : null}
      <div className="post-main">
        {showToc ? (
          <details className="toc-mobile">
            <summary>Contents</summary>
            <div className="toc" style={{ display: "block", position: "static", marginTop: 12 }}>
              <TocList toc={toc} active={active} />
            </div>
          </details>
        ) : null}
        <MarkdownContent markdown={markdown} />
      </div>
    </div>
  );
}
