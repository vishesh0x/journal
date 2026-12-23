import { useRef, useState } from "react";
import { animate } from "animejs";
import { Check, Link2, Mail } from "@/components/ui-icons";
import mailAnim from "react-useanimations/lib/mail";
import twitterAnim from "react-useanimations/lib/twitterX";
import linkedinAnim from "react-useanimations/lib/linkedin";
import { AnimatedHost } from "@/components/animated-icon";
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
    <div className="share-row" role="group" aria-label="Share this post">
      <span className="small" style={{ marginRight: 6 }}>
        Share
      </span>
      <span role="status" className="visually-hidden">
        {copied ? "Link copied" : ""}
      </span>
      <button type="button" className="share-btn" onClick={copy}>
        <span ref={icon} style={{ display: "grid" }}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
        </span>
        {copied ? "Copied" : "Copy link"}
      </button>
      {motion("anim_hover") ? (
        <>
          <AnimatedHost animation={twitterAnim} fallback={Link2} size={16} as={(events, i, label) => (
            <a {...events} className="share-btn" href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`} target="_blank" rel="noreferrer noopener">{i} {label}</a>
          )}>Post</AnimatedHost>
          <AnimatedHost animation={linkedinAnim} fallback={Link2} size={16} as={(events, i, label) => (
            <a {...events} className="share-btn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${link}`} target="_blank" rel="noreferrer noopener">{i} {label}</a>
          )}>Share</AnimatedHost>
        </>
      ) : (
        <>
          <a className="share-btn" href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`} target="_blank" rel="noreferrer noopener">
            <BrandIcon name="x" size={14} /> Post
          </a>
          <a className="share-btn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${link}`} target="_blank" rel="noreferrer noopener">
            <BrandIcon name="linkedin" size={14} /> Share
          </a>
        </>
      )}
      <AnimatedHost animation={mailAnim} fallback={Mail} size={16} as={(events, i, label) => (
        <a {...events} className="share-btn" href={`mailto:?subject=${text}&body=${link}`}>{i} {label}</a>
      )}>Email</AnimatedHost>
    </div>
  );
}
