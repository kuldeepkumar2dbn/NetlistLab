import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnalyticsTracker } from './components/AnalyticsTracker';
import { AppLayout } from './components/layout/AppLayout';
import { RequireAuth } from './components/auth/RequireAuth';
import { Skeleton } from './components/ui';
import { AuthProvider } from './features/auth/AuthContext';
import { useAuth } from './features/auth/useAuth';
import { ThemeProvider } from './features/theme/ThemeContext';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryDetailPage } from './pages/CategoryDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreProjectsPage } from './pages/ExploreProjectsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { RegisterPage } from './pages/RegisterPage';

const EditProjectPage = lazy(() =>
  import('./pages/EditProjectPage').then((m) => ({ default: m.EditProjectPage })),
);
const PortfolioEditorPage = lazy(() =>
  import('./pages/PortfolioEditorPage').then((m) => ({ default: m.PortfolioEditorPage })),
);
const SubmitProjectPage = lazy(() =>
  import('./pages/SubmitProjectPage').then((m) => ({ default: m.SubmitProjectPage })),
);
const RoadmapsPage = lazy(() =>
  import('./pages/RoadmapsPage').then((m) => ({ default: m.RoadmapsPage })),
);
const RoadmapDetailPage = lazy(() =>
  import('./pages/RoadmapDetailPage').then((m) => ({ default: m.RoadmapDetailPage })),
);
const IdeasPage = lazy(() =>
  import('./pages/IdeasPage').then((m) => ({ default: m.IdeasPage })),
);
const TeamsPage = lazy(() =>
  import('./pages/TeamsPage').then((m) => ({ default: m.TeamsPage })),
);
const MentorsPage = lazy(() =>
  import('./pages/MentorsPage').then((m) => ({ default: m.MentorsPage })),
);
const ResumeBuilderPage = lazy(() =>
  import('./pages/ResumeBuilderPage').then((m) => ({ default: m.ResumeBuilderPage })),
);
const OpportunitiesPage = lazy(() =>
  import('./pages/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage })),
);
const PostOpportunityPage = lazy(() =>
  import('./pages/PostOpportunityPage').then((m) => ({ default: m.PostOpportunityPage })),
);
const RecruiterDashboardPage = lazy(() =>
  import('./pages/RecruiterDashboardPage').then((m) => ({ default: m.RecruiterDashboardPage })),
);
const VerifyCertificatePage = lazy(() =>
  import('./pages/VerifyCertificatePage').then((m) => ({ default: m.VerifyCertificatePage })),
);
const NewsPage = lazy(() =>
  import('./pages/NewsPage').then((m) => ({ default: m.NewsPage })),
);
const NewsDetailPage = lazy(() =>
  import('./pages/NewsDetailPage').then((m) => ({ default: m.NewsDetailPage })),
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const CommunityThreadPage = lazy(() =>
  import('./pages/CommunityThreadPage').then((m) => ({ default: m.CommunityThreadPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })),
);
const StorePage = lazy(() =>
  import('./pages/StorePage').then((m) => ({ default: m.StorePage })),
);
const AdminLayout = lazy(() =>
  import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage })),
);
const AdminProjectsPage = lazy(() =>
  import('./pages/admin/AdminProjectsPage').then((m) => ({ default: m.AdminProjectsPage })),
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })),
);
const AdminModerationPage = lazy(() =>
  import('./pages/admin/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage })),
);
const AdminBannersPage = lazy(() =>
  import('./pages/admin/AdminBannersPage').then((m) => ({ default: m.AdminBannersPage })),
);
const AdminAuditPage = lazy(() =>
  import('./pages/admin/AdminAuditPage').then((m) => ({ default: m.AdminAuditPage })),
);
const AdminNewsPage = lazy(() =>
  import('./pages/admin/AdminNewsPage').then((m) => ({ default: m.AdminNewsPage })),
);
const AdminOpportunitiesPage = lazy(() =>
  import('./pages/admin/AdminOpportunitiesPage').then((m) => ({ default: m.AdminOpportunitiesPage })),
);
const AdminMentorsPage = lazy(() =>
  import('./pages/admin/AdminMentorsPage').then((m) => ({ default: m.AdminMentorsPage })),
);
const AdminAccessPage = lazy(() =>
  import('./pages/admin/AdminAccessPage').then((m) => ({ default: m.AdminAccessPage })),
);
const AdminDataMatrixPage = lazy(() =>
  import('./pages/admin/AdminDataMatrixPage').then((m) => ({ default: m.AdminDataMatrixPage })),
);
const AdminStorePage = lazy(() =>
  import('./pages/admin/AdminStorePage').then((m) => ({ default: m.AdminStorePage })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

function ProfileRedirect() {
  const { user, profile, isLoading } = useAuth();
  if (isLoading) return <RouteFallback />;
  if (!user) return <Navigate to="/login" replace />;
  if (profile?.username) {
    return <Navigate to={`/profile/${profile.username}`} replace />;
  }
  const emailLocal = (user.email ?? 'builder').split('@')[0] || 'builder';
  const baseSlug = emailLocal
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-|-$/g, '');
  const fallbackUsername = `${baseSlug || 'builder'}-${user.id.slice(0, 6)}`;
  return <Navigate to={`/profile/${fallbackUsername}`} replace />;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <AnalyticsTracker />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/explore" element={<ExploreProjectsPage />} />
              <Route path="/projects" element={<ExploreProjectsPage />} />
              <Route path="/projects/:slug" element={<ProjectDetailPage />} />
              <Route path="/projects/:slug/edit" element={<EditProjectPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/categories/:slug" element={<CategoryDetailPage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/news/:slug" element={<NewsDetailPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/community/:slug" element={<CommunityThreadPage />} />
              <Route
                path="/submit"
                element={
                  <RequireAuth>
                    <SubmitProjectPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/submit-project"
                element={
                  <RequireAuth>
                    <SubmitProjectPage />
                  </RequireAuth>
                }
              />
              <Route path="/profile" element={<ProfileRedirect />} />
              <Route path="/profile/:username" element={<ProfilePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/dashboard/portfolio" element={<PortfolioEditorPage />} />
              <Route path="/dashboard/resume" element={<ResumeBuilderPage />} />
              <Route path="/roadmaps" element={<RoadmapsPage />} />
              <Route path="/roadmaps/:slug" element={<RoadmapDetailPage />} />
              <Route path="/ideas" element={<IdeasPage />} />
              <Route path="/teams" element={<TeamsPage />} />
              <Route path="/mentors" element={<MentorsPage />} />
              <Route path="/opportunities" element={<OpportunitiesPage />} />
              <Route
                path="/opportunities/post"
                element={
                  <RequireAuth>
                    <PostOpportunityPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/hire"
                element={
                  <RequireAuth>
                    <PostOpportunityPage />
                  </RequireAuth>
                }
              />
              <Route path="/store" element={<StorePage />} />
              <Route path="/recruiter" element={<RecruiterDashboardPage />} />
              <Route path="/verify/:code" element={<VerifyCertificatePage />} />
              <Route
                path="/about"
                element={
                  <PlaceholderPage
                    title="About NetlistLab"
                    description="NetlistLab is where hardware, software, and AI builders document, share, and collaborate on real engineering projects."
                    phase="Info"
                  />
                }
              />
              <Route
                path="/contact"
                element={
                  <PlaceholderPage
                    title="Contact NetlistLab"
                    description="Reach out for community partnerships, build challenges, or platform feedback."
                    phase="Support"
                  />
                }
              />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/admin"
                element={
                  <RequireAuth requireAdmin allowSubadmin>
                    <AdminLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="data-matrix" element={<AdminDataMatrixPage />} />
                <Route path="moderation" element={<AdminModerationPage />} />
                <Route path="banners" element={<AdminBannersPage />} />
                <Route path="news" element={<AdminNewsPage />} />
                <Route path="opportunities" element={<AdminOpportunitiesPage />} />
                <Route path="mentors" element={<AdminMentorsPage />} />
                <Route path="store" element={<AdminStorePage />} />
                <Route path="access" element={<AdminAccessPage />} />
                <Route path="audit" element={<AdminAuditPage />} />
                <Route path="projects" element={<AdminProjectsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
