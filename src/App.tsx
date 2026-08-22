import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import {
  AdminRoute,
  JudgeRoute,
  PublicOnlyRoute,
  ParticipantRoute,
  RegistrationRoute,
} from './components/ProtectedRoute';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { AuthLoadingSkeleton } from './components/AuthLoadingSkeleton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SmoothScroll } from './components/layout/SmoothScroll';

// Route-level code splitting with React.lazy
const Landing = lazy(() => import('./pages/Landing').then(m => ({ default: m.Landing })));
const Login = lazy(() => import('./pages/auth/Login').then(m => ({ default: m.Login })));
const SignUp = lazy(() => import('./pages/auth/SignUp').then(m => ({ default: m.SignUp })));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword').then(m => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword').then(m => ({ default: m.ResetPassword })));

const Registration = lazy(() => import('./pages/registration/Registration').then(m => ({ default: m.Registration })));
const Review = lazy(() => import('./pages/registration/Review').then(m => ({ default: m.Review })));
const Success = lazy(() => import('./pages/registration/Success').then(m => ({ default: m.Success })));
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard').then(m => ({ default: m.Dashboard })));

const AdminLogin = lazy(() => import('./pages/admin/AdminLogin').then(m => ({ default: m.AdminLogin })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const AdminRegistrations = lazy(() => import('./pages/admin/AdminRegistrations').then(m => ({ default: m.AdminRegistrations })));
const AdminTeamDetail = lazy(() => import('./pages/admin/AdminTeamDetail').then(m => ({ default: m.AdminTeamDetail })));
const AdminExport = lazy(() => import('./pages/admin/AdminExport').then(m => ({ default: m.AdminExport })));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings').then(m => ({ default: m.AdminSettings })));

const JudgePortal = lazy(() => import('./pages/judge/JudgePortal').then(m => ({ default: m.JudgePortal })));
import { AdminLayout } from './components/layout/AdminLayout';
import { NotFound } from './pages/NotFound';

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SmoothScroll>
          <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<AuthLoadingSkeleton />}>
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
                  <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPassword /></PublicOnlyRoute>} />
                  <Route path="/reset-password" element={<PublicOnlyRoute><ResetPassword /></PublicOnlyRoute>} />

                  {/* Registration Wizard (unsubmitted participants only) */}
                  <Route
                    path="/register"
                    element={
                      <RegistrationRoute>
                        <Registration />
                      </RegistrationRoute>
                    }
                  />
                  <Route
                    path="/register/review"
                    element={
                      <RegistrationRoute>
                        <Review />
                      </RegistrationRoute>
                    }
                  />
                  <Route
                    path="/register/success"
                    element={
                      <ParticipantRoute>
                        <Success />
                      </ParticipantRoute>
                    }
                  />

                  {/* Participant Dashboard */}
                  <Route
                    path="/dashboard"
                    element={
                      <ParticipantRoute>
                        <Dashboard />
                      </ParticipantRoute>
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

                  {/* Explicit 404 page */}
                  <Route path="/404" element={<NotFound />} />
                </Route>

                {/* Admin login */}
                <Route element={<AppLayout hideFooter />}>
                  <Route path="/admin/login" element={<AdminLogin />} />
                </Route>

                {/* Authenticated Admin Dashboard & Operations (Dedicated Admin Console Layout) */}
                <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/registrations" element={<AdminRegistrations />} />
                  <Route path="/admin/registrations/:id" element={<AdminTeamDetail />} />
                  <Route path="/admin/export" element={<AdminExport />} />
                  <Route path="/admin/settings" element={<AdminSettings />} />
                </Route>

                {/* Catch-all for any unknown route → in-place 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </SmoothScroll>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
