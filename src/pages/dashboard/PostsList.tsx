import { ExternalLink, Plus, Trash2 } from "@/components/ui-icons";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { DashboardShell } from "@/components/dashboard-shell";
import { PageHead, StatusChip } from "@/components/dash";
import { Blot } from "@/components/blot";
import { MonthBars, ReadBars } from "@/components/charts";
import { api } from "@/lib/api";
import { useDocumentMeta } from "@/lib/head";

type Overview = { published: number; drafts: number; subscribers: number; tagCount: number };
type AdminPost = {
  id: string;
  title: string;
  slug: string;
  status: string;
  published_at: string | null;
  updated_at: string;
  view_count: number;
};

export default function PostsList() {
  useDocumentMeta({ title: "Posts", noindex: true });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const overview = useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/overview") });
  const posts = useQuery({ queryKey: ["admin-posts"], queryFn: () => api.get<AdminPost[]>("/posts/admin") });

  const create = useMutation({
    mutationFn: () => api.post<{ id: string }>("/posts/admin"),
    onSuccess: (created) => navigate(`/dashboard/posts/${created.id}`),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/posts/admin/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      queryClient.invalidateQueries({ queryKey: ["overview"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  const all = posts.data ?? [];
  const published = all.filter((p) => p.status === "published");
  const scheduled = published.filter((p) => p.published_at && new Date(p.published_at) > new Date()).length;
  const states = [
    { label: "Published", value: published.length - scheduled },
    { label: "Scheduled", value: scheduled },
    { label: "Drafts", value: all.length - published.length },
  ];

  if (posts.isError && !posts.data)
    return (
      <DashboardShell>
        <ErrorState onRetry={() => posts.refetch()} />
      </DashboardShell>
    );
  return (
    <DashboardShell>
      <div className="dash-main">
        <PageHead
          title="Posts"
          hint="Drafts stay private until you publish them."
          action={
            <button type="button" onClick={() => create.mutate()} disabled={create.isPending} className="btn">
              <Plus size={18} aria-hidden="true" /> {create.isPending ? "Creating…" : "New post"}
            </button>
          }
        />

        {all.length ? (
          <div className="overview">
            <MonthBars dates={published.map((p) => p.published_at)} title="Publishing by month" />
            <ReadBars items={published.map((p) => ({ id: p.id, title: p.title, views: p.view_count }))} title="Most read" />
            <div className="chart chart-ink">
              <p className="h-title">Your posts</p>
              <div className="split" aria-hidden="true">
                {states.map((s) => (s.value ? <span key={s.label} data-state={s.label} style={{ flexGrow: s.value }} /> : null))}
              </div>
              <dl className="split-key">
                {states.map((s) => (
                  <div key={s.label}>
                    <dt>
                      <i data-state={s.label} aria-hidden="true" />
                      {s.label}
                    </dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <Link to="/dashboard/subscribers" className="chart chart-pop">
              <span className="big-n">{overview.data?.subscribers ?? 0}</span>
              <span>{overview.data?.subscribers === 1 ? "subscriber" : "subscribers"} on your mailing list</span>
            </Link>
          </div>
        ) : null}

        <div className="panel">
          {posts.isLoading ? (
            <p className="panel-empty">Loading posts…</p>
          ) : all.length === 0 ? (
            <div className="empty">
              <Blot whole mood="sleepy" />
              <p>No posts yet. Choose New post to write the first one.</p>
            </div>
          ) : (
            all.map((post) => (
              <div key={post.id} className="panel-row">
                <div className="row-main">
                  <button type="button" onClick={() => navigate(`/dashboard/posts/${post.id}`)} className="row-title">
                    {post.title}
                  </button>
                  <p className="small mt-1">
                    {/* the date the list is sorted by: publish date, or last edit for an undated draft */}
                    /{post.slug},{" "}
                    {post.published_at
                      ? `${new Date(post.published_at) > new Date() ? "scheduled" : "published"} ${new Date(post.published_at).toLocaleDateString()}`
                      : `updated ${new Date(post.updated_at).toLocaleDateString()}`}
                  </p>
                </div>
                <StatusChip on={post.status === "published"}>{post.status}</StatusChip>
                {post.status === "published" ? (
                  <span className="small">
                    {post.view_count} {post.view_count === 1 ? "view" : "views"}
                  </span>
                ) : null}
                {post.status === "published" ? (
                  <a href={`/posts/${post.slug}`} target="_blank" rel="noreferrer" className="icon-btn" aria-label={`View ${post.title}`} title="View on the site">
                    <ExternalLink size={18} aria-hidden="true" />
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Delete “${post.title}”? This can’t be undone.`)) remove.mutate(post.id);
                  }}
                  className="icon-btn danger"
                  aria-label={`Delete ${post.title}`}
                  title="Delete"
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
