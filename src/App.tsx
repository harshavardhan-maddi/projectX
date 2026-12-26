import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';
import { NotificationProvider } from './context/NotificationContext';
import { LiveProvider } from './context/LiveContext';
import { AppLayout } from './components/layout/AppLayout';

// Pages
import { ExplorePage } from './pages/ExplorePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { PublishProjectPage } from './pages/PublishProjectPage';
import { EditProjectPage } from './pages/EditProjectPage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { InstitutionDashboardPage } from './pages/InstitutionDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { SavedProjectsPage } from './pages/SavedProjectsPage';
import { CirclePage } from './pages/CirclePage';
import { ChatPage } from './pages/ChatPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AddGithubPage } from './pages/AddGithubPage';
import { AboutPage } from './pages/AboutPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Old /explore links (bookmarks, shared URLs) land on the home page, keeping ?sort= / ?q=
const ExploreRedirect: React.FC = () => {
  const { search } = useLocation();
  return <Navigate to={`/${search}`} replace />;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProjectProvider>
          <LiveProvider>
          <NotificationProvider>
            <AppLayout>
              <Routes>
                <Route path="/" element={<ExplorePage />} />
                <Route path="/explore" element={<ExploreRedirect />} />
                <Route path="/project/:id" element={<ProjectDetailPage />} />
                <Route path="/publish" element={<PublishProjectPage />} />
                <Route path="/edit/:id" element={<EditProjectPage />} />
                <Route path="/profile/:id" element={<StudentProfilePage />} />
                <Route path="/dashboard" element={<UserDashboardPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/institution" element={<InstitutionDashboardPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/saved" element={<SavedProjectsPage />} />
                <Route path="/circle" element={<CirclePage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:userId" element={<ChatPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/add-github" element={<AddGithubPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AppLayout>
          </NotificationProvider>
          </LiveProvider>
        </ProjectProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
