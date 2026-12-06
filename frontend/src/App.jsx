import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout.jsx';
import { RedirectIfSignedIn, RequireAuth } from './components/RouteGuards.jsx';
import { PageSkeleton } from './components/Skeleton.jsx';

// Each page is its own chunk, so the first load only downloads what it needs.
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const SignupPage = lazy(() => import('./pages/SignupPage.jsx'));
const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const AssistantPage = lazy(() => import('./pages/AssistantPage.jsx'));
const HistoryPage = lazy(() => import('./pages/HistoryPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

export function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route element={<RedirectIfSignedIn />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>

        <Route path="/privacy" element={<PrivacyPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/assistant/:conversationId?" element={<AssistantPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/you" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
