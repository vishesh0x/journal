import { useMemo } from "react";
import { HUES, hash } from "@/lib/hues";

/** A generated cover for posts without one: a half-open concertina. The same slug always gets the same picture. */
export function CoverArt({ seed }: { seed: string }) {
  const { back, folds } = useMemo(() => {
    const h = hash(seed || "journal");
    const wave = Array.from({ length: 12 }, (_, i) => 1 + 0.85 * Math.sin(i * (0.5 + (h % 5) * 0.12) + (h % 7)));
    const total = wave.reduce((a, b) => a + b, 0);
    let x = 0;
    return {
      back: HUES[h % HUES.length],
      folds: wave.map((v, i) => {
        const w = (v / total) * 400;
        const lean = i % 2 ? 26 : -26;
        const d = `M${x} ${70 - lean}L${x + w} ${70 + lean}V${230 + lean}L${x} ${230 - lean}Z`;
        x += w;
        return { d, hue: HUES[((h >>> 4) + (i % 2 ? 1 : 3)) % HUES.length] };
      }),
    };
  }, [seed]);
  return (
    <svg className="cover-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="400" height="300" style={{ fill: `var(--pop-${back})` }} />
      {folds.map((f, i) => (
        <path key={i} d={f.d} style={{ fill: `var(--pop-${f.hue})` }} />
      ))}
    </svg>
  );
}
