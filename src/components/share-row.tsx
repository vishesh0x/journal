import { useRef, useState } from "react";
import { animate } from "animejs";
import { Check, Link2, Mail } from "lucide-react";
import { BrandIcon } from "@/lib/icons";
import { useAppearance } from "@/lib/appearance";

export function ShareRow({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const icon = useRef<HTMLSpanElement>(null);
  const { motion } = useAppearance();
  const url = typeof location === "undefined" ? "" : location.href;
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (icon.current && motion("anim_hover")) animate(icon.current, { scale: [0.4, 1], rotate: [-30, 0], duration: 600, ease: "outBack" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the other buttons still work */
    }
  }

  return (
    <div className="share-row" role="group" aria-label="Share this entry">
      <span className="eyebrow" style={{ marginRight: 6 }}>
        Share
      </span>
      <button type="button" className="share-btn" onClick={copy}>
        <span ref={icon} style={{ display: "grid" }}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
        </span>
        {copied ? "Copied" : "Copy link"}
      </button>
      <a className="share-btn" href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`} target="_blank" rel="noreferrer noopener">
        <BrandIcon name="x" size={14} /> Post
      </a>
      <a className="share-btn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${link}`} target="_blank" rel="noreferrer noopener">
        <BrandIcon name="linkedin" size={14} /> Share
      </a>
      <a className="share-btn" href={`mailto:?subject=${text}&body=${link}`}>
        <Mail size={15} aria-hidden="true" /> Email
      </a>
    </div>
  );
}
