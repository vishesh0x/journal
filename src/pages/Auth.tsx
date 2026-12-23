import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/theme-toggle";
import { Blot } from "@/components/blot";
import { Elastic } from "@/components/elastic";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDocumentMeta } from "@/lib/head";

export default function Auth() {
  useDocumentMeta({ title: "Sign in", noindex: true });
  const { loading, needsBootstrap, refresh } = useAuth();
  // Hold the form back until the first "is there an account yet?" answer is in: no Sign in -> Create account flip.
  const [ready, setReady] = useState(!loading);
  useEffect(() => {
    if (!loading) setReady(true);
  }, [loading]);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupToken, setSetupToken] = useState("");
  const [needsSetupToken, setNeedsSetupToken] = useState(false);

  useEffect(() => {
    api
      .get<{ needsSetupToken?: boolean }>("/auth/bootstrap-status")
      .then((res) => setNeedsSetupToken(Boolean(res.needsSetupToken)))
      .catch(() => setNeedsSetupToken(false));
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = needsBootstrap ? "/auth/register" : "/auth/login";
      await api.post(endpoint, needsBootstrap ? { email, password, setupToken } : { email, password });
      await refresh();
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-surface="app" className="grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="auth-side">
        <Elastic as="p" text="Write it down while it is still yours." stripes />
      </aside>

      <main className="flex items-center justify-center" style={{ padding: "var(--space-md) var(--gutter)" }}>
        <div className="w-full max-w-sm">
          <div className="mb-4 flex items-center justify-between">
            <Link to="/" className="text-link">
              See the site
            </Link>
            <ThemeToggle />
          </div>

          {!ready ? (
            <p role="status" className="muted">
              Loading…
            </p>
          ) : (
            <>
          {/* it watches you type your email and shuts its eyes for the password */}
          <Blot mood={secret ? "hide" : "look"} className="auth-blot" />
          <div className="auth-card">
          <h1 className="display-s">
            {needsBootstrap ? "Create your account" : "Sign in"}
          </h1>
          <p className="muted mt-3">
            {needsBootstrap
              ? "The first account created becomes the owner of this journal."
              : "Only the owner of this journal can publish."}
          </p>

          <form onSubmit={onSubmit} className="auth-form mt-5" onFocus={(e) => setSecret((e.target as Element).id !== "auth-email" && e.target instanceof HTMLInputElement)} onBlur={() => setSecret(false)}>
            <label htmlFor="auth-email" className="form-label">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field"
            />
            <label htmlFor="auth-password" className="form-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={needsBootstrap ? 8 : undefined}
              autoComplete={needsBootstrap ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
            {needsBootstrap && needsSetupToken ? (
              <>
                <label htmlFor="auth-setup" className="form-label">
                  Setup code
                </label>
                <input
                  id="auth-setup"
                  type="password"
                  required
                  autoComplete="off"
                  value={setupToken}
                  onChange={(e) => setSetupToken(e.target.value)}
                  className="field"
                />
              </>
            ) : null}
            <button type="submit" disabled={busy} className="btn w-full">
              {busy ? (needsBootstrap ? "Creating account…" : "Signing in…") : needsBootstrap ? "Create account" : "Sign in"}
            </button>
          </form>

          {error ? (
            <p role="alert" className="notice mt-5">
              {error}
            </p>
          ) : null}
          </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
