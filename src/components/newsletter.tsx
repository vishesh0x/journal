import { useState } from "react";
import { api } from "@/lib/api";
import { Blot } from "./blot";
import { Postmark, Stamp } from "./stamp";

export function Newsletter({ headline, blurb }: { headline: string; blurb: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" | "error"; message?: string }>({ kind: "idle" });

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setState({ kind: "busy" });
    try {
      const result = await api.post<{ ok: boolean; message: string }>("/subscribers/subscribe", { email });
      setState({ kind: "done", message: result.message });
      setEmail("");
    } catch (error) {
      setState({ kind: "error", message: error instanceof Error ? error.message : "Something went wrong." });
    }
  }

  const done = state.kind === "done";
  return (
    <section className="newsletter" aria-labelledby="newsletter-h">
      <div className="container news-row">
        <div>
          <h2 id="newsletter-h" className="display-s">
            {headline}
          </h2>
          {blurb ? <p className="lead mt-4">{blurb}</p> : null}
        </div>
        <div className="postcard force-light" data-state={state.kind}>
          <div className="postcard-paper">
            <div className="postcard-stamp">
              <Stamp>
                <Blot />
              </Stamp>
              {done ? <Postmark date={new Date().toISOString()} /> : null}
            </div>
            {done ? null : (
              <form onSubmit={onSubmit}>
                <label htmlFor="newsletter-email" className="form-label">
                  Your email address
                </label>
                <input id="newsletter-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field" aria-invalid={state.kind === "error" || undefined} aria-describedby="newsletter-status" />
                <button type="submit" disabled={state.kind === "busy"} className="btn">
                  {state.kind === "busy" ? "Subscribing…" : "Subscribe"}
                </button>
              </form>
            )}
            {/* always in the page, so screen readers announce the message when it fills in */}
            <p id="newsletter-status" role="status" className={done ? "h-section" : "postcard-note"}>
              {state.message}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
