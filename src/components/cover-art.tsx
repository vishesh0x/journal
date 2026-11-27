import { useMemo } from "react";

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A generated cover for posts without a photo. It is deterministic (same title, same picture) and
 * drawn with the site palette, so it follows whatever colours the owner picks in Appearance.
 */
export function CoverArt({ seed }: { seed: string }) {
  const shapes = useMemo(() => {
    const h = hash(seed || "journal");
    const r = rng(h);
    const kind = h % 4;
    const out: React.ReactNode[] = [<rect key="bg" className="art-c" width="400" height="300" />];

    if (kind === 0) {
      // low sun over a field of lines
      const cx = 90 + r() * 220;
      const cy = 90 + r() * 70;
      const rad = 50 + r() * 50;
      out.push(<circle key="sun" className="art-a" cx={cx} cy={cy} r={rad} />);
      for (let i = 0; i < 9; i++) out.push(<rect key={`l${i}`} className="art-b" x="0" y={170 + i * 15} width="400" height={1 + i * 0.6} />);
    } else if (kind === 1) {
      // concentric rings
      const cx = 120 + r() * 160;
      const cy = 90 + r() * 120;
      for (let i = 1; i <= 9; i++) out.push(<circle key={`r${i}`} className="art-s" cx={cx} cy={cy} r={i * 22} />);
      out.push(<circle key="dot" className="art-a" cx={cx + (r() - 0.5) * 120} cy={cy + (r() - 0.5) * 80} r={26 + r() * 20} />);
    } else if (kind === 2) {
      // dot matrix with a big half-moon
      for (let x = 0; x < 14; x++) for (let y = 0; y < 10; y++) out.push(<circle key={`d${x}-${y}`} className="art-b" cx={20 + x * 28} cy={20 + y * 28} r="2" opacity="0.55" />);
      const px = 80 + r() * 240;
      out.push(<path key="moon" className="art-a" d={`M${px - 90} 300 A90 90 0 0 1 ${px + 90} 300 Z`} />);
      out.push(<circle key="c" className="art-sa" cx={px} cy="300" r="120" />);
    } else {
      // stacked shapes
      out.push(<circle key="a" className="art-a" cx={110 + r() * 60} cy={120 + r() * 60} r={70 + r() * 30} />);
      out.push(<rect key="b" className="art-b" x={190 + r() * 60} y={50 + r() * 50} width="110" height="150" rx="6" transform={`rotate(${Math.round(r() * 30 - 15)} 250 125)`} />);
      out.push(<circle key="s" className="art-s" cx={260 + r() * 50} cy={190 + r() * 40} r={60 + r() * 30} />);
      out.push(<rect key="ln" className="art-b" x="0" y={248 + r() * 20} width="400" height="2" />);
    }
    return out;
  }, [seed]);

  return (
    <svg className="cover-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true" focusable="false">
      {shapes}
    </svg>
  );
}
