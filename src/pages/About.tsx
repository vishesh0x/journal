import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { MarkdownContent } from "@/components/markdown-content";
import { ErrorState } from "@/components/error-state";
import { PageSkeleton } from "@/components/skeletons";
import { SplitText } from "@/components/motion";
import { useAppearance } from "@/lib/appearance";
import { BrandIcon } from "@/lib/icons";
import { decodeEmail } from "@/lib/obfuscate";
import { useDocumentMeta } from "@/lib/head";
import { optimizedImageUrl } from "@shared/image";
import { SOCIAL_PLATFORMS } from "@/lib/api";

export default function About() {
  const { settings } = useAppearance();
  useDocumentMeta({
    title: settings ? `About, ${settings.site_name}` : undefined,
    description: settings?.author_bio || settings?.description,
    image: settings?.author_avatar_url || settings?.default_og_image,
  });

  if (!settings) return <PageSkeleton />;
  if (!settings.author_name && !settings.about_markdown) return <ErrorState />;
  const socials = SOCIAL_PLATFORMS.filter((k) => settings.social_links?.[k] && k !== "website");

  return (
    <div className="container">
      <header className="page-head">
        <div className="flex flex-col gap-6">
          <SplitText as="h1" className="display" text={settings.author_name} />
          {settings.author_bio ? <p className="lead">{settings.author_bio}</p> : null}
          <div className="social-row">
            {socials.map((key) => {
              const raw = settings.social_links[key]!;
              const value = key === "email" ? decodeEmail(raw) : raw;
              const href = key === "email" ? (value.startsWith("mailto:") ? value : `mailto:${value}`) : value;
              return (
                <a key={key} href={href} target="_blank" rel="noreferrer noopener" className="social-btn" aria-label={key}>
                  {key === "email" ? <Mail size={18} strokeWidth={1.75} aria-hidden="true" /> : <BrandIcon name={key} size={18} />}
                </a>
              );
            })}
          </div>
        </div>
        {settings.author_avatar_url ? (
          <img
            src={optimizedImageUrl(settings.author_avatar_url, { width: 720 }, settings.image_resizing_enabled) ?? undefined}
            alt={settings.author_name}
            className="portrait"
            style={{ maxWidth: "26rem", justifySelf: "end" }}
            data-reveal="scale"
          />
        ) : null}
      </header>
      {/* hidden while it is empty or still the starter text, which readers would see as an unfinished page */}
      {settings.about_markdown?.trim() && !settings.about_markdown.includes("Write something about yourself here") ? (
        <div className="band row-2">
          <h2 className="h-section sticky-head">
            The longer version
          </h2>
          <MarkdownContent markdown={settings.about_markdown} className="max-w-[68ch]" />
        </div>
      ) : null}
    </div>
  );
}
