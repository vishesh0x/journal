import { Check, Plus, Trash2 } from "@/components/ui-icons";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { DashboardShell } from "@/components/dashboard-shell";
import { Field, PageHead, TextArea } from "@/components/dash";
import { api, type Tag } from "@/lib/api";
import { TOPIC_ICONS, TOPIC_ICON_NAMES, TopicIcon, topicIconName } from "@/lib/icons";
import { useDocumentMeta } from "@/lib/head";

function IconPicker({ value, name, onChange }: { value: string | null; name: string; onChange: (icon: string | null) => void }) {
  const current = topicIconName(value, name);
  return (
    <div>
      <p className="form-label">Icon</p>
      <div className="icon-grid" role="group" aria-label="Choose an icon">
        {TOPIC_ICON_NAMES.map((n) => {
          const Glyph = TOPIC_ICONS[n]!;
          return (
            <button key={n} type="button" className="icon-cell" aria-pressed={value ? value === n : false} onClick={() => onChange(n)} title={n} aria-label={n}>
              <Glyph size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <p className="form-hint flex items-center gap-2">
        {value ? (
          <>
            <TopicIcon icon={value} size={14} /> {value}.{" "}
            <button type="button" className="linkbtn" onClick={() => onChange(null)}>
              Pick automatically
            </button>
          </>
        ) : (
          <>
            <TopicIcon icon={current} size={14} /> Picked automatically from the name ({current}). Choose one to override.
          </>
        )}
      </p>
    </div>
  );
}

export default function TagsManager() {
  useDocumentMeta({ title: "Topics", noindex: true });
  const queryClient = useQueryClient();
  const tags = useQuery({ queryKey: ["admin-tags"], queryFn: () => api.get<Tag[]>("/tags/admin") });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin-tags"] });

  const add = useMutation({
    mutationFn: () => api.post("/tags/admin", { name, description: description || null, icon }),
    onSuccess: () => {
      setName("");
      setDescription("");
      setIcon(null);
      setError(null);
      invalidate();
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not save."),
  });

  const update = useMutation({
    mutationFn: (tag: Tag & { icon: string | null }) => api.post("/tags/admin", { id: tag.id, name: tag.name, description: tag.description ?? null, icon: tag.icon }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not save."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/tags/admin/${id}`),
    onSuccess: invalidate,
  });

  if (tags.isError && !tags.data)
    return (
      <DashboardShell>
        <ErrorState onRetry={() => tags.refetch()} />
      </DashboardShell>
    );
  return (
    <DashboardShell>
      <div className="dash-main narrow">
        <PageHead title="Topics" hint="Group posts so readers can follow a thread." />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) add.mutate();
          }}
          className="section-card mb-8"
          style={{ borderRadius: "var(--radius-panel)" }}
        >
          <Field id="topic-name" label="Topic name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="For example, Cities" />
          <TextArea
            id="topic-desc"
            label="Short description"
            rows={4}
            value={description}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A sentence or two about what this topic covers. It appears at the top of the topic page."
            hint={`${description.length} of 500 characters`}
          />
          <IconPicker value={icon} name={name} onChange={setIcon} />
          <button type="submit" className="btn self-start" disabled={add.isPending || !name.trim()}>
            <Plus size={18} aria-hidden="true" /> Add topic
          </button>
        </form>
        {error ? (
          <p role="alert" className="notice mb-4">
            {error}
          </p>
        ) : null}

        <div className="panel">
          {!tags.data ? (
            <p className="panel-empty">Loading…</p>
          ) : tags.data.length === 0 ? (
            <p className="panel-empty">No topics yet.</p>
          ) : (
            (tags.data ?? []).map((tag) => (
              <div key={tag.id} style={{ display: "contents" }}>
                <div className="panel-row">
                  <button type="button" className="icon-btn" style={{ background: "var(--color-paper-3)" }} onClick={() => setEditing(editing === tag.id ? null : tag.id)} aria-expanded={editing === tag.id} aria-label={`Change icon for ${tag.name}`} title="Change icon">
                    <TopicIcon icon={tag.icon} name={tag.name} size={20} />
                  </button>
                  <div className="row-main">
                    <p className="font-bold">{tag.name}</p>
                    <p className="small mt-1">
                      /tags/{tag.slug}
                      {tag.description ? `, ${tag.description}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete the topic “${tag.name}”?`)) remove.mutate(tag.id);
                    }}
                    className="icon-btn danger"
                    aria-label={`Delete ${tag.name}`}
                    title="Delete"
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
                {editing === tag.id ? (
                  <div className="panel-row" style={{ display: "block" }}>
                    <IconPicker value={tag.icon ?? null} name={tag.name} onChange={(next) => update.mutate({ ...tag, icon: next })} />
                    <button type="button" className="btn-ghost btn-sm mt-3" onClick={() => setEditing(null)}>
                      <Check size={14} aria-hidden="true" /> Done
                    </button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
