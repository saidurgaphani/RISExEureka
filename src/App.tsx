import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ScrollToTop } from './components/layout/ScrollToTop';

// Public pages
import { Landing } from './pages/Landing';
import { Login } from './pages/auth/Login';
import { SignUp } from './pages/auth/SignUp';

// Participant Registration & Dashboard
import { Registration } from './pages/registration/Registration';
import { Review } from './pages/registration/Review';
import { Success } from './pages/registration/Success';
import { Dashboard } from './pages/dashboard/Dashboard';

// Admin pages
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminRegistrations } from './pages/admin/AdminRegistrations';
import { AdminTeamDetail } from './pages/admin/AdminTeamDetail';
import { AdminExport } from './pages/admin/AdminExport';
import { AdminSettings } from './pages/admin/AdminSettings';

import { JudgePortal } from './pages/judge/JudgePortal';
import { NotFound } from './pages/NotFound';
import { SmoothScroll } from './components/layout/SmoothScroll';

export function App() {
  return (
    <AuthProvider>
      <SmoothScroll>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
          {/* Public & Participant Routes */}
          <Route element={<AppLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />

            {/* Registration Wizard (Protected) */}
            <Route
              path="/register"
              element={
                <ProtectedRoute>
                  <Registration />
                </ProtectedRoute>
              }
            />
            <Route
              path="/register/review"
              element={
                <ProtectedRoute>
                  <Review />
                </ProtectedRoute>
              }
            />
            <Route
              path="/register/success"
              element={
                <ProtectedRoute>
                  <Success />
                </ProtectedRoute>
              }
            />

            {/* Participant Dashboard (Protected) */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            {/* Judge Evaluation Portal */}
            <Route
              path="/judge"
              element={
                <ProtectedRoute requiredRole="judge">
                  <JudgePortal />
                </ProtectedRoute>
              }
            />

            {/* 404 Error Page */}
            <Route path="/404" element={<NotFound />} />
          </Route>

          {/* Admin Routes with AppLayout (hides participant footer on admin console) */}
          <Route element={<AppLayout hideFooter />}>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/registrations"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminRegistrations />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/registrations/:id"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminTeamDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/export"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminExport />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminSettings />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Catch-all for any unknown or out-of-website route -> 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </SmoothScroll>
  </AuthProvider>
);
}

export default App;
