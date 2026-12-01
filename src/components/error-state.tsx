import { Component, type ReactNode } from "react";

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="container" style={{ paddingTop: "var(--space-3xl)" }}>
      <div className="tile tone-d flex max-w-xl flex-col gap-4">
        <h1 className="h-section">Couldn’t load this page</h1>
        <p>The site couldn’t reach its data. Try refreshing. If this keeps happening, the site may be misconfigured.</p>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="btn self-start">
            Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Shows ErrorState (with a reload) instead of a blank page when a page throws, most often because its code
 * chunk failed to download (offline, or an old tab after a deploy). It clears itself on the next navigation.
 */
export class PageErrorBoundary extends Component<{ resetKey: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <ErrorState onRetry={() => location.reload()} /> : this.props.children;
  }
}
