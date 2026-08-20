import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import {
  AuthenticatedRoute,
  AdminRoute,
  JudgeRoute,
  PublicOnlyRoute,
} from './components/ProtectedRoute';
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
import { Unauthorized } from './pages/Unauthorized';
import { SmoothScroll } from './components/layout/SmoothScroll';

export function App() {
  return (
    <AuthProvider>
      <SmoothScroll>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
          {/* ============================================================
              Public & Participant Routes
              ============================================================ */}
          <Route element={<AppLayout />}>
            {/* Fully public */}
            <Route path="/" element={<Landing />} />

            {/* Auth pages — redirect away if already logged in */}
            <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><SignUp /></PublicOnlyRoute>} />

            {/* Registration Wizard (any authenticated user) */}
            <Route
              path="/register"
              element={
                <AuthenticatedRoute>
                  <Registration />
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/register/review"
              element={
                <AuthenticatedRoute>
                  <Review />
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/register/success"
              element={
                <AuthenticatedRoute>
                  <Success />
                </AuthenticatedRoute>
              }
            />

            {/* Participant Dashboard (any authenticated user) */}
            <Route
              path="/dashboard"
              element={
                <AuthenticatedRoute>
                  <Dashboard />
                </AuthenticatedRoute>
              }
            />

            {/* Judge Evaluation Portal (judge role only) */}
            <Route
              path="/judge"
              element={
                <JudgeRoute>
                  <JudgePortal />
                </JudgeRoute>
              }
            />

            {/* Error pages */}
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/404" element={<NotFound />} />
          </Route>

          {/* ============================================================
              Admin Routes (hides participant footer)
              ============================================================ */}
          <Route element={<AppLayout hideFooter />}>
            {/* Admin login — public, but redirect away if already admin */}
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* All admin pages — admin role only */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/registrations"
              element={
                <AdminRoute>
                  <AdminRegistrations />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/registrations/:id"
              element={
                <AdminRoute>
                  <AdminTeamDetail />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/export"
              element={
                <AdminRoute>
                  <AdminExport />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <AdminRoute>
                  <AdminSettings />
                </AdminRoute>
              }
            />
          </Route>

          {/* Catch-all for any unknown route → 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </SmoothScroll>
  </AuthProvider>
);
}

export default App;
