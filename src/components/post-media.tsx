import { useState } from "react";
import { COVER_WIDTHS, imageSrcSet, optimizedImageUrl } from "@shared/image";
import { useAppearance } from "@/lib/appearance";
import { CoverArt } from "./cover-art";

/** A post's cover photo, or generated art when it has none or the file is gone (and the owner allows that). Fills its parent. */
export function PostMedia({ url, seed, sizes = "(min-width: 64rem) 40vw, 100vw", eager = false }: { url?: string | null; seed: string; sizes?: string; eager?: boolean }) {
  const { settings, appearance } = useAppearance();
  const resizing = settings?.image_resizing_enabled;
  const [broken, setBroken] = useState<string | null>(null);
  if (url && url !== broken) {
    return (
      <img
        src={optimizedImageUrl(url, { width: 1120 }, resizing) ?? url}
        srcSet={imageSrcSet(url, resizing)}
        sizes={sizes}
        alt=""
        onError={() => setBroken(url)}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        width={COVER_WIDTHS[8]}
        height={Math.round(COVER_WIDTHS[8] * 0.75)}
      />
    );
  }
  return appearance.show_cover_art ? <CoverArt seed={seed} /> : null;
}
