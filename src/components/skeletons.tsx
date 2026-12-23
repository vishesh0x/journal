import { Blot } from "./blot";

function shimmer(className: string, style?: React.CSSProperties) {
  return <div className={`skeleton ${className}`} style={style} />;
}

/** Full-page loading state, used for route-level Suspense fallbacks. It appears after a short delay, so quick loads never flash it. */
export function PageSkeleton() {
  return (
    <div className="container state" role="status">
      <Blot whole className="blot-bob" />
      <p className="muted">Fetching the page…</p>
    </div>
  );
}

/** Mimics a post card (cover, meta, title) while the list is loading. */
export function PostCardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      {shimmer("skeleton-pic")}
      {shimmer("h-3 w-1/2")}
      {shimmer("h-7 w-4/5")}
      {shimmer("h-4 w-full")}
    </div>
  );
}

export function PostListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid-3" style={{ marginTop: "var(--space-xl)" }}>
      {Array.from({ length: count }).map((_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Holds the Home page's first screen while it loads. */
export function FeaturedPostSkeleton() {
  return <div className="skeleton hero" />;
}
