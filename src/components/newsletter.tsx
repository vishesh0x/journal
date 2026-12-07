import { useState } from "react";
import { ArrowRight, Check, Mail } from "lucide-react";
import { api } from "@/lib/api";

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

  return (
    <section className="newsletter" data-reveal="">
      <div className="flex flex-col gap-4">
        <span className="ico-badge">{state.kind === "done" ? <Check size={20} aria-hidden="true" /> : <Mail size={20} strokeWidth={1.75} aria-hidden="true" />}</span>
        <h2 className="h-section">{headline}</h2>
        <p className="lead">{blurb}</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label htmlFor="newsletter-email" className="visually-hidden">
          Email address
        </label>
        <div className="news-form">
          <input id="newsletter-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" className="field" />
          <button type="submit" disabled={state.kind === "busy"} className="btn">
            {state.kind === "busy" ? "Adding" : "Subscribe"} <ArrowRight size={16} className="nudge" aria-hidden="true" />
          </button>
        </div>
        {/* always in the page, so screen readers announce the message when it fills in */}
        <p role="status" className={state.message ? (state.kind === "error" ? "notice" : "small") : undefined} style={state.message && state.kind !== "error" ? { color: "var(--color-signal)", fontWeight: 600 } : undefined}>
          {state.message}
        </p>
        {!state.message ? <p className="small">One email per new entry. Unsubscribe any time.</p> : null}
      </form>
    </section>
  );
}
