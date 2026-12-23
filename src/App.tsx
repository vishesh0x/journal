import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Suspense, lazy, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { PageSkeleton } from "@/components/skeletons";
import { PageErrorBoundary } from "@/components/error-state";

import SiteLayout from "@/components/site-shell";
import Home from "@/pages/Home";
const PostDetail = lazy(() => import("@/pages/PostDetail"));
const Archive = lazy(() => import("@/pages/Archive"));
const Search = lazy(() => import("@/pages/Search"));
const TagDetail = lazy(() => import("@/pages/TagDetail"));
const About = lazy(() => import("@/pages/About"));
const CustomPage = lazy(() => import("@/pages/StaticPage"));
const PrivacyPage = lazy(() => import("@/pages/StaticPage").then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("@/pages/StaticPage").then((m) => ({ default: m.TermsPage })));
const Auth = lazy(() => import("@/pages/Auth"));
const Colophon = lazy(() => import("@/pages/Colophon"));
const Unsubscribe = lazy(() => import("@/pages/Unsubscribe"));
import NotFound from "@/pages/NotFound";

// Dashboard routes are only ever visited by the site owner, so they're
// split into separate chunks and only downloaded when actually
// navigated to — public visitors never pay for this code.
const PostsList = lazy(() => import("@/pages/dashboard/PostsList"));
const PostEditor = lazy(() => import("@/pages/dashboard/PostEditor"));
const TagsManager = lazy(() => import("@/pages/dashboard/TagsManager"));
const PagesList = lazy(() => import("@/pages/dashboard/PagesList"));
const PageEditor = lazy(() => import("@/pages/dashboard/PageEditor"));
const Subscribers = lazy(() => import("@/pages/dashboard/Subscribers"));
const Settings = lazy(() => import("@/pages/dashboard/Settings"));
const Media = lazy(() => import("@/pages/dashboard/Media"));
const Appearance = lazy(() => import("@/pages/dashboard/Appearance"));

function RequireAdmin({ children }: { children: ReactNode }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <PageSkeleton />;
  if (!isAuthenticated || !isAdmin) return <Navigate to="/auth" replace />;
  return (
    <PageErrorBoundary resetKey={pathname}>
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
    </PageErrorBoundary>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/archive" element={<Archive />} />
        <Route path="/search" element={<Search />} />
        <Route path="/about" element={<About />} />
        <Route path="/colophon" element={<Colophon />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/posts/:slug" element={<PostDetail />} />
        <Route path="/tags/:slug" element={<TagDetail />} />
        <Route path="/p/:slug" element={<CustomPage />} />
        <Route path="/unsubscribe" element={<Unsubscribe />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/auth" element={<PageErrorBoundary resetKey="/auth"><Auth /></PageErrorBoundary>} />
      <Route
        path="/dashboard"
        element={
          <RequireAdmin>
            <PostsList />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/posts/:id"
        element={
          <RequireAdmin>
            <PostEditor />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/pages"
        element={
          <RequireAdmin>
            <PagesList />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/pages/:id"
        element={
          <RequireAdmin>
            <PageEditor />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/tags"
        element={
          <RequireAdmin>
            <TagsManager />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/subscribers"
        element={
          <RequireAdmin>
            <Subscribers />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/settings"
        element={
          <RequireAdmin>
            <Settings />
          </RequireAdmin>
        }
      />

      <Route
        path="/dashboard/appearance"
        element={
          <RequireAdmin>
            <Appearance />
          </RequireAdmin>
        }
      />
      <Route
        path="/dashboard/media"
        element={
          <RequireAdmin>
            <Media />
          </RequireAdmin>
        }
      />

      
    </Routes>
    </Suspense>
  );
}
