import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "./theme-toggle";
import { ExternalLink, FileText, Images, LogOut, Palette, PenLine, Settings as Cog, Tag, Users, type LucideIcon } from "lucide-react";
import { useAppearance } from "@/lib/appearance";
import { BrandMark } from "@/components/brand-mark";

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: "/dashboard", label: "Posts", icon: PenLine, end: true },
  { to: "/dashboard/pages", label: "Pages", icon: FileText },
  { to: "/dashboard/media", label: "Images", icon: Images },
  { to: "/dashboard/tags", label: "Topics", icon: Tag },
  { to: "/dashboard/subscribers", label: "Subscribers", icon: Users },
  { to: "/dashboard/appearance", label: "Appearance", icon: Palette },
  { to: "/dashboard/settings", label: "Settings", icon: Cog },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { refresh } = useAuth();
  const { settings } = useAppearance();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await api.post("/auth/logout");
    await refresh();
    navigate("/auth", { replace: true });
  }

  return (
    <div data-surface="app" className="min-h-screen bg-background lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="border-b border-border lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex flex-col gap-3 px-5 py-4 lg:h-full lg:gap-6 lg:py-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="dash-brand wordmark">
              <BrandMark name={settings?.site_name} />
              {settings?.site_name ?? "Journal"}
            </Link>
            <ThemeToggle always />
          </div>

          {/* phones: one row that scrolls sideways, so the links don't push the page down */}
          <nav aria-label="Dashboard" className="-mx-5 flex gap-1 overflow-x-auto px-5 *:shrink-0 *:whitespace-nowrap lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {NAV.map(({ to, label, end, icon: Glyph }) => (
              <NavLink key={to} to={to} end={end} className="nav-link nav-icon-link">
                <Glyph size={18} strokeWidth={1.75} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-3 lg:mt-auto lg:flex-col lg:items-start">
            <a href="/" target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-2">
              <ExternalLink size={16} aria-hidden="true" /> View the site
            </a>
            <button type="button" onClick={signOut} className="btn-ghost">
              <LogOut size={18} aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="min-w-0 outline-none">
        {children}
      </main>
    </div>
  );
}
