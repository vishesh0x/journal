import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, Eye, LayoutGrid, Loader, Moon, Palette, RotateCcw, Save, Sun, Type, Zap, type LucideIcon } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState } from "@/components/error-state";
import { PageHead, Select } from "@/components/dash";
import { CoverArt } from "@/components/cover-art";
import { api, type SiteSettings } from "@/lib/api";
import { contrastRatio, previewAppearance, useAppearance } from "@/lib/appearance";
import {
  FONT_PACKS,
  HOME_LAYOUTS,
  HOME_SWITCHES,
  MOTION_MASTER,
  MOTION_SWITCHES,
  NAV_STYLES,
  POST_SWITCHES,
  RADII,
  VISITOR_SWITCHES,
  type SwitchMeta,
} from "@/lib/appearance-meta";
import { DEFAULT_APPEARANCE, PALETTES, normalizeAppearance, resolveColors, type Appearance, type AppearanceKey, type PaletteKey } from "@shared/appearance";
import { useDocumentMeta } from "@/lib/head";

/* ---------- small building blocks ---------- */

function Block({ icon: Glyph, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section className="section-card ap-section">
      <header>
        <span className="ico-badge">
          <Glyph size={17} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  );
}

function OptionCard({ selected, onClick, children, label }: { selected: boolean; onClick: () => void; children: ReactNode; label: string }) {
  return (
    <button type="button" className="opt-card" aria-pressed={selected} onClick={onClick} aria-label={label}>
      <span className="opt-check" aria-hidden="true">
        <Check size={12} strokeWidth={3} />
      </span>
      {children}
    </button>
  );
}

function SwitchRow({ meta, checked, onChange, disabled }: { meta: SwitchMeta; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const Glyph = meta.icon;
  const id = `sw-${meta.key}`;
  return (
    <div className={`switch-row${disabled ? " is-off" : ""}`}>
      <span className="sw-ico">
        <Glyph size={18} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <label className="sw-text" htmlFor={id}>
        <div className="sw-label">{meta.label}</div>
        <div className="sw-hint">{meta.hint}</div>
      </label>
      <input id={id} type="checkbox" role="switch" className="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </div>
  );
}

function ColorPick({ id, label, value, effective, onChange }: { id: string; label: string; value: string; effective: string; onChange: (v: string) => void }) {
  return (
    <div className="color-pick">
      <label htmlFor={id} className="form-label" style={{ marginBottom: 0 }}>
        {label}
      </label>
      <div className="color-pick-row">
        <input id={id} type="color" value={effective} onChange={(e) => onChange(e.target.value)} />
        <code>{effective.toUpperCase()}</code>
      </div>
      {value ? (
        <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => onChange("")}>
          Use palette colour
        </button>
      ) : (
        <span className="form-hint" style={{ marginTop: 0 }}>
          From the palette
        </span>
      )}
    </div>
  );
}

function MiniPreview({ mode, name, headline }: { mode: "light" | "dark"; name: string; headline: string }) {
  return (
    <div className={`mini ${mode === "dark" ? "force-dark" : "force-light"}`} aria-label={`${mode} preview`}>
      <div className="mini-nav">
        <span>{name}</span>
        <span className="pill">Subscribe</span>
      </div>
      <h3>{headline}</h3>
      <div className="mini-art">
        <CoverArt seed={`${mode}-${name}`} />
      </div>
      <p>The accent is for actions and live status only. Everything else is ink on paper.</p>
      <div className="chips">
        <span className="chip">Topic</span>
        <span className="chip" style={{ borderColor: "var(--color-accent)", color: "var(--color-signal)" }}>
          Active
        </span>
      </div>
    </div>
  );
}

/* ---------- the page ---------- */

export default function AppearancePage() {
  useDocumentMeta({ title: "Appearance", noindex: true });
  const queryClient = useQueryClient();
  const { reapply } = useAppearance();
  const settings = useQuery({ queryKey: ["admin-settings"], queryFn: () => api.get<SiteSettings>("/settings/admin") });
  const [draft, setDraft] = useState<Appearance | null>(null);
  const [themeMode, setThemeMode] = useState<SiteSettings["theme_mode"]>("system");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (settings.data && !draft) {
      setDraft(normalizeAppearance(settings.data.appearance, false));
      setThemeMode(settings.data.theme_mode);
    }
  }, [settings.data, draft]);

  // live preview on the real page while editing; put the saved look back when leaving
  useEffect(() => {
    if (draft) previewAppearance(draft);
  }, [draft]);
  // A ref, so the cleanup runs on unmount only: a new reapply identity (settings refetched) must not wipe the preview.
  const reapplyRef = useRef(reapply);
  reapplyRef.current = reapply;
  useEffect(() => () => reapplyRef.current(), []);

  const baseline = useMemo(() => (settings.data ? JSON.stringify([normalizeAppearance(settings.data.appearance, false), settings.data.theme_mode]) : ""), [settings.data]);
  const dirty = draft ? JSON.stringify([draft, themeMode]) !== baseline : false;

  const save = useMutation({
    mutationFn: () => api.put("/settings/admin", { appearance: draft, theme_mode: themeMode }),
    onSuccess: async () => {
      setSaved(true);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["settings", "public"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      setTimeout(() => setSaved(false), 2500);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not save."),
  });

  if (!draft && settings.isError) {
    return (
      <DashboardShell>
        <ErrorState onRetry={() => settings.refetch()} />
      </DashboardShell>
    );
  }

  if (!draft || !settings.data) {
    return (
      <DashboardShell>
        <p className="dash-main muted">Loading appearance…</p>
      </DashboardShell>
    );
  }

  const set = <K extends AppearanceKey>(key: K, value: Appearance[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const colors = resolveColors(draft);
  const lowLight = contrastRatio(colors.light.accent, colors.light.bg) < 3;
  const lowDark = contrastRatio(colors.dark.accent, colors.dark.bg) < 3;
  const inkLight = contrastRatio(colors.light.ink, colors.light.bg) < 4.5;
  const inkDark = contrastRatio(colors.dark.ink, colors.dark.bg) < 4.5;
  const m = draft.animations;
  const siteName = settings.data.site_name;

  function pickPalette(key: PaletteKey) {
    // choosing a palette clears the hand-picked colours so the choice is visible straight away
    setDraft((d) => (d ? { ...d, palette: key, light_bg: "", light_ink: "", light_accent: "", dark_bg: "", dark_ink: "", dark_accent: "" } : d));
  }

  return (
    <DashboardShell>
      <div className="dash-main">
        <PageHead title="Appearance" hint="Choose colours, type and layout, and switch features on or off. This page previews your changes live. Visitors see them after you save." />

        <div className="ap-layout">
          <div className="flex flex-col gap-6">
            <Block icon={Palette} title="Colours">
              <div className="opt-grid">
                {(Object.keys(PALETTES) as PaletteKey[]).map((key) => {
                  const p = PALETTES[key];
                  return (
                    <OptionCard key={key} selected={draft.palette === key} onClick={() => pickPalette(key)} label={`${p.label} palette`}>
                      <span className="swatches" aria-hidden="true">
                        <i style={{ background: p.light.bg }} />
                        <i style={{ background: p.light.ink }} />
                        <i style={{ background: p.light.accent }} />
                        <i style={{ background: p.dark.bg }} />
                      </span>
                      <span className="opt-name">{p.label}</span>
                      <span className="opt-note">{p.note}</span>
                    </OptionCard>
                  );
                })}
              </div>

              <div>
                <p className="form-label flex items-center gap-2">
                  <Sun size={15} aria-hidden="true" /> Light mode colours
                </p>
                <div className="color-grid">
                  <ColorPick id="c-lb" label="Paper" value={draft.light_bg} effective={colors.light.bg} onChange={(v) => set("light_bg", v)} />
                  <ColorPick id="c-li" label="Ink (text)" value={draft.light_ink} effective={colors.light.ink} onChange={(v) => set("light_ink", v)} />
                  <ColorPick id="c-la" label="Accent (buttons, links)" value={draft.light_accent} effective={colors.light.accent} onChange={(v) => set("light_accent", v)} />
                </div>
                {lowLight || inkLight ? (
                  <p className="notice mt-3 flex items-center gap-2" role="status">
                    <AlertTriangle size={15} aria-hidden="true" /> {inkLight ? "Text is hard to read on this paper colour." : "The accent is faint on this paper colour; links may be hard to see."}
                  </p>
                ) : null}
              </div>

              <div>
                <p className="form-label flex items-center gap-2">
                  <Moon size={15} aria-hidden="true" /> Dark mode colours
                </p>
                <div className="color-grid">
                  <ColorPick id="c-db" label="Paper" value={draft.dark_bg} effective={colors.dark.bg} onChange={(v) => set("dark_bg", v)} />
                  <ColorPick id="c-di" label="Ink (text)" value={draft.dark_ink} effective={colors.dark.ink} onChange={(v) => set("dark_ink", v)} />
                  <ColorPick id="c-da" label="Accent (buttons, links)" value={draft.dark_accent} effective={colors.dark.accent} onChange={(v) => set("dark_accent", v)} />
                </div>
                {lowDark || inkDark ? (
                  <p className="notice mt-3 flex items-center gap-2" role="status">
                    <AlertTriangle size={15} aria-hidden="true" /> {inkDark ? "Text is hard to read on this paper colour." : "The accent is faint on this paper colour; links may be hard to see."}
                  </p>
                ) : null}
              </div>
            </Block>

            <Block icon={Type} title="Type and shape">
              <div>
                <p className="form-label">Font pairing</p>
                <div className="opt-grid">
                  {FONT_PACKS.map((f) => (
                    <OptionCard key={f.key} selected={draft.font_pack === f.key} onClick={() => set("font_pack", f.key as Appearance["font_pack"])} label={`${f.label} fonts`}>
                      <span style={{ fontFamily: f.display, fontSize: "2rem", lineHeight: 1, fontWeight: 300, letterSpacing: "-0.04em" }}>Aa</span>
                      <span className="opt-name" style={{ fontFamily: f.body }}>
                        {f.label}
                      </span>
                      <span className="opt-note">{f.note}</span>
                    </OptionCard>
                  ))}
                </div>
              </div>
              <div>
                <p className="form-label">Corners</p>
                <div className="opt-grid">
                  {RADII.map((r) => (
                    <OptionCard key={r.key} selected={draft.radius === r.key} onClick={() => set("radius", r.key as Appearance["radius"])} label={`${r.label} corners`}>
                      <span style={{ display: "block", height: 38, border: "1.5px solid var(--color-ink)", borderRadius: r.r, borderBottomRightRadius: 0, borderBottomLeftRadius: 0, borderBottom: 0 }} aria-hidden="true" />
                      <span className="opt-name">{r.label}</span>
                      <span className="opt-note">{r.note}</span>
                    </OptionCard>
                  ))}
                </div>
              </div>
              <div>
                <p className="form-label">Menu</p>
                <div className="opt-grid">
                  {NAV_STYLES.map((n) => (
                    <OptionCard key={n.key} selected={draft.nav_style === n.key} onClick={() => set("nav_style", n.key as Appearance["nav_style"])} label={n.label}>
                      <span style={{ display: "block", height: 26, border: "1.5px solid var(--color-ink)", borderRadius: n.key === "floating" ? 99 : 0, margin: n.key === "floating" ? "0 6px" : "0 -14px", borderInline: n.key === "bar" ? 0 : undefined }} aria-hidden="true" />
                      <span className="opt-name">{n.label}</span>
                      <span className="opt-note">{n.note}</span>
                    </OptionCard>
                  ))}
                </div>
              </div>
              <SwitchRow meta={{ key: "grain", label: "Paper grain", hint: "A faint film-grain texture over the whole site. Subtle, a little analog.", icon: Eye }} checked={draft.grain} onChange={(v) => set("grain", v)} />
            </Block>

            <Block icon={LayoutGrid} title="Home page">
              <div>
                <p className="form-label">Layout of the latest writing</p>
                <div className="opt-grid">
                  {HOME_LAYOUTS.map((l) => (
                    <OptionCard key={l.key} selected={draft.home_layout === l.key} onClick={() => set("home_layout", l.key as Appearance["home_layout"])} label={`${l.label} layout`}>
                      <span className="layout-thumb" style={{ gridTemplateColumns: l.key === "list" ? "1fr" : "repeat(3, 1fr)" }} aria-hidden="true">
                        {l.cells.map((c, i) => (
                          <i key={i} style={{ gridColumn: l.key === "magazine" && i === 0 ? "span 2" : undefined, height: l.key === "list" ? 8 : undefined }} />
                        ))}
                      </span>
                      <span className="opt-name">{l.label}</span>
                      <span className="opt-note">{l.note}</span>
                    </OptionCard>
                  ))}
                </div>
              </div>
              <div className="switch-group">
                {HOME_SWITCHES.map((s) => (
                  <SwitchRow key={s.key} meta={s} checked={Boolean(draft[s.key])} onChange={(v) => set(s.key, v as never)} />
                ))}
              </div>
            </Block>

            <Block icon={Eye} title="Posts">
              <div className="switch-group">
                {POST_SWITCHES.map((s) => (
                  <SwitchRow key={s.key} meta={s} checked={Boolean(draft[s.key])} onChange={(v) => set(s.key, v as never)} />
                ))}
              </div>
            </Block>

            <Block icon={Sun} title="Visitor features">
              <div className="switch-group">
                {VISITOR_SWITCHES.map((s) => (
                  <SwitchRow key={s.key} meta={s} checked={Boolean(draft[s.key])} onChange={(v) => set(s.key, v as never)} />
                ))}
              </div>
              <Select id="ap-theme" label="Default theme" value={themeMode} onChange={(e) => setThemeMode(e.target.value as SiteSettings["theme_mode"])} hint={draft.theme_toggle ? "What new visitors see first. They can still switch." : "The theme every visitor sees, because the switch is off."}>
                <option value="system">Match the visitor’s device</option>
                <option value="light">Always light</option>
                <option value="dark">Always dark</option>
              </Select>
            </Block>

            <Block icon={Zap} title="Motion">
              <div className="switch-group">
                <SwitchRow meta={MOTION_MASTER} checked={m} onChange={(v) => set("animations", v)} />
                {MOTION_SWITCHES.map((s) => (
                  <SwitchRow key={s.key} meta={s} checked={Boolean(draft[s.key])} disabled={!m} onChange={(v) => set(s.key, v as never)} />
                ))}
              </div>
            </Block>
          </div>

          <aside className="ap-aside ap-preview" aria-label="Preview">
            <p className="eyebrow">
              <Eye size={13} aria-hidden="true" /> Live preview
            </p>
            <MiniPreview mode="light" name={siteName} headline={settings.data.tagline || "A field journal"} />
            <MiniPreview mode="dark" name={siteName} headline={settings.data.tagline || "A field journal"} />
            <p className="form-hint">Your whole dashboard is also wearing these colours right now. Try the sun/moon button to check both modes.</p>
          </aside>
        </div>

        <div className="ap-save">
          <div className="small" role="status">
            {error ? <span className="notice">{error}</span> : saved ? <span className="flex items-center gap-2"><Check size={16} aria-hidden="true" /> Saved. Visitors may take up to a minute to see it.</span> : dirty ? "You have unsaved changes." : "Everything is saved."}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={() => { setDraft({ ...DEFAULT_APPEARANCE }); setThemeMode("system"); }}>
              <RotateCcw size={16} aria-hidden="true" /> Reset to defaults
            </button>
            <button type="button" className="btn-ghost" disabled={!dirty} onClick={() => { setDraft(normalizeAppearance(settings.data!.appearance, false)); setThemeMode(settings.data!.theme_mode); }}>
              Discard
            </button>
            <button type="button" className="btn" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? <Loader size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />} Save appearance
            </button>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
