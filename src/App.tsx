import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/admin/AdminLayout';
import { AppLayout } from './components/layout/AppLayout';
import { AuthProvider } from './features/auth/AuthContext';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminProjectsPage } from './pages/admin/AdminProjectsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryDetailPage } from './pages/CategoryDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreProjectsPage } from './pages/ExploreProjectsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { RegisterPage } from './pages/RegisterPage';
import { SubmitProjectPage } from './pages/SubmitProjectPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects" element={<ExploreProjectsPage />} />
          <Route path="/projects/:slug" element={<ProjectDetailPage />} />
          <Route
            path="/projects/:slug/edit"
            element={
              <PlaceholderPage
                title="Edit Project"
                description="Owner-only dynamic project editor. Scheduled for Phase 4."
                phase="Phase 4"
              />
            }
          />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/categories/:slug" element={<CategoryDetailPage />} />
          <Route path="/submit-project" element={<SubmitProjectPage />} />
          <Route path="/profile/:username" element={<ProfilePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="projects" element={<AdminProjectsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
