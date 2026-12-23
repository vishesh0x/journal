import { Component, type ReactNode } from "react";
import { isMissing } from "@/lib/api";
import { Blot } from "./blot";

export function ErrorState({ onRetry, error, what = "page" }: { onRetry?: () => void; error?: unknown; what?: string }) {
  if (isMissing(error))
    return (
      <div className="container state">
        <Blot whole mood="worry" />
        <h1 className="display-s">This {what} doesn’t exist</h1>
        <p className="lead">It may have been deleted, or the link may have a typo.</p>
      </div>
    );
  return (
    <div className="container state">
      <Blot whole mood="worry" />
      <h1 className="display-s">This page didn’t load</h1>
      <p className="lead">The site couldn’t reach its data. Check your connection, then try again.</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn">
          Try again
        </button>
      ) : null}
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
