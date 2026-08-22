import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Lazy-loaded Page Components for performance optimization & code splitting
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Profile = lazy(() => import('./pages/Profile'));
const Users = lazy(() => import('./pages/Users'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));

// Milestone 2 pages
const TrafficMonitoring = lazy(() => import('./pages/TrafficMonitoring'));
const LiveMap = lazy(() => import('./pages/LiveMap'));
const RoadManagement = lazy(() => import('./pages/RoadManagement'));
const NavigationPage = lazy(() => import('./pages/Navigation'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Reports = lazy(() => import('./pages/Reports'));

// Milestone 3 pages
const TrafficHeatmap = lazy(() => import('./pages/TrafficHeatmap'));
const TrafficAlerts = lazy(() => import('./pages/TrafficAlerts'));
const AIInsights = lazy(() => import('./pages/AIInsights'));

// Main layout wrapper for logged-in users with Mobile sidebar drawer integration
const AppLayout = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isNavPage = location.pathname === '/navigation';

  return (
    <div className="min-h-screen bg-background flex flex-col text-text font-sans overflow-hidden">
      <Navbar onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
      <div className="flex flex-1 relative overflow-hidden">
        <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} isNavPage={isNavPage} />
        <main className={`flex-1 ${isNavPage ? 'p-0 overflow-hidden h-[calc(100vh-73px)]' : 'p-6 md:p-8 overflow-y-auto max-h-[calc(100vh-73px)]'}`}>
          <div className={isNavPage ? 'h-full w-full' : 'max-w-7xl mx-auto animate-fade-in'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Suspense fallback={<PageLoader />}>
          <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={<Navigate to="/traffic-monitoring" replace />}
          />

          <Route
            path="/traffic-monitoring"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <TrafficMonitoring />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/live-map"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <LiveMap />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/road-management"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <RoadManagement />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/navigation"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <NavigationPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Analytics />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/heatmap"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <TrafficHeatmap />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/alerts"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <TrafficAlerts />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/ai-insights"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <AIInsights />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Reports />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Profile />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AppLayout>
                  <Users />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          {/* Error Pages */}
          <Route path="/404" element={<NotFound />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}

export default App;
