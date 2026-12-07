import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastProvider } from './hooks/useToast';
import ToastContainer from './components/Toast';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

import DashboardPage from './pages/DashboardPage';
import DsaTopicsPage from './pages/DsaTopicsPage';
import DailyProblemPage from './pages/DailyProblemPage';
import ProblemsListPage from './pages/ProblemsListPage';
import ProblemWorkspacePage from './pages/ProblemWorkspacePage';
import RoadmapsListPage from './pages/RoadmapsListPage';
import RoadmapDetailPage from './pages/RoadmapDetailPage';
import SkillsPage from './pages/SkillsPage';
import ResumeAnalysisPage from './pages/ResumeAnalysisPage';
import NotesPage from './pages/NotesPage';
import EventsPage from './pages/EventsPage';
import PlacementPrepPage from './pages/PlacementPrepPage';
import ProfilePage from './pages/ProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import ProgressPage from './pages/ProgressPage';

import AdminLayout from './pages/admin/AdminLayout';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminProblemsPage from './pages/admin/AdminProblemsPage';
import AdminDsaTopicsPage from './pages/admin/AdminDsaTopicsPage';
import AdminRoadmapsPage from './pages/admin/AdminRoadmapsPage';
import AdminSkillsPage from './pages/admin/AdminSkillsPage';
import AdminEventsPage from './pages/admin/AdminEventsPage';
import AdminActivityPage from './pages/admin/AdminActivityPage';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
        <NotificationProvider>
          <ToastProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Authenticated student routes */}
              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/dsa" element={<DsaTopicsPage />} />
                <Route path="/daily-problem" element={<DailyProblemPage />} />
                <Route path="/problems" element={<ProblemsListPage />} />
                <Route path="/problems/:slug" element={<ProblemWorkspacePage />} />
                <Route path="/roadmaps" element={<RoadmapsListPage />} />
                <Route path="/roadmaps/:slug" element={<RoadmapDetailPage />} />
                <Route path="/skills" element={<SkillsPage />} />
                <Route path="/resume" element={<ResumeAnalysisPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/placement" element={<PlacementPrepPage />} />
                <Route path="/progress" element={<ProgressPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              {/* Admin routes */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="problems" element={<AdminProblemsPage />} />
                <Route path="dsa" element={<AdminDsaTopicsPage />} />
                <Route path="roadmaps" element={<AdminRoadmapsPage />} />
                <Route path="skills" element={<AdminSkillsPage />} />
                <Route path="events" element={<AdminEventsPage />} />
                <Route path="activity" element={<AdminActivityPage />} />
              </Route>

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <ToastContainer />
          </ToastProvider>
        </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
