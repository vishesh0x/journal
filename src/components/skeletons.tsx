function shimmer(className: string, style?: React.CSSProperties) {
  return <div className={`skeleton ${className}`} style={style} />;
}

/** Generic full-page skeleton, used for route-level Suspense fallbacks. */
export function PageSkeleton() {
  return (
    <div className="container" style={{ paddingBlock: "var(--space-2xl)" }}>
      {shimmer("h-10 w-64")}
      <div className="mt-8 space-y-4">
        {shimmer("h-4 w-full")}
        {shimmer("h-4 w-5/6")}
        {shimmer("h-4 w-2/3")}
      </div>
    </div>
  );
}

/** Mimics a post card (cover, meta, title) while the list is loading. */
export function PostCardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      {shimmer("", { aspectRatio: "4 / 3", borderRadius: "var(--radius-card)" })}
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

/** Mimics the Home page's masthead while loading. */
export function FeaturedPostSkeleton() {
  return (
    <div className="masthead">
      <div className="space-y-4" style={{ marginTop: "var(--space-xl)" }}>
        {shimmer("h-24 w-full")}
        {shimmer("h-24 w-4/5")}
      </div>
    </div>
  );
}
