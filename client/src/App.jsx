import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import { ProtectedRoute, GuestRoute } from './routes/guards';
import AppShell from './components/layout/AppShell';
import SiteLayout from './components/layout/SiteLayout';
import FullScreenLoader from './components/ui/FullScreenLoader';
import ErrorBoundary from './components/ErrorBoundary';

// Marketing
const Home = lazy(() => import('./pages/marketing/Home'));
const HowItWorks = lazy(() => import('./pages/marketing/HowItWorks'));
const Categories = lazy(() => import('./pages/marketing/Categories'));
const Faq = lazy(() => import('./pages/marketing/Faq'));
const About = lazy(() => import('./pages/marketing/About'));
const Contact = lazy(() => import('./pages/marketing/Contact'));
const Privacy = lazy(() => import('./pages/marketing/Legal').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('./pages/marketing/Legal').then((m) => ({ default: m.Terms })));
const Security = lazy(() => import('./pages/marketing/Legal').then((m) => ({ default: m.Security })));

// Auth
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail'));

// Provider
const ProviderHome = lazy(() => import('./pages/provider/ProviderHome'));
const Onboarding = lazy(() => import('./pages/provider/Onboarding'));
const Status = lazy(() => import('./pages/provider/Status'));

// Admin
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProviders = lazy(() => import('./pages/admin/Providers'));
const AdminProviderDetail = lazy(() => import('./pages/admin/ProviderDetail'));
const AdminActivity = lazy(() => import('./pages/admin/Activity'));
const AdminMessages = lazy(() => import('./pages/admin/Messages'));

// Shared
const Settings = lazy(() => import('./pages/account/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/security" element={<Security />} />
          </Route>

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>
          {/* Reachable signed in or out: these come from email links. */}
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          <Route element={<ProtectedRoute allow="provider" />}>
            <Route element={<AppShell />}>
              <Route path="/app" element={<ProviderHome />} />
              <Route path="/app/profile" element={<Onboarding />} />
              <Route path="/app/status" element={<Status />} />
              <Route path="/app/settings" element={<Settings />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allow="admin" />}>
            <Route element={<AppShell />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/providers" element={<AdminProviders />} />
              <Route path="/admin/providers/:id" element={<AdminProviderDetail />} />
              <Route path="/admin/activity" element={<AdminActivity />} />
              <Route path="/admin/messages" element={<AdminMessages />} />
              <Route path="/admin/settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Old paths from the first version of the app. */}
          <Route path="/provider/*" element={<Navigate to="/app" replace />} />
          <Route path="/dashboard" element={<Navigate to="/app" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
