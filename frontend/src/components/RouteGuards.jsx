import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { PageSkeleton } from './Skeleton.jsx';

/** Only signed-in users may see these routes; others are sent to sign in. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageSkeleton />;
  if (status === 'signedOut')
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Sign-in and sign-up pages: signed-in users go straight to Home. */
export function RedirectIfSignedIn() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageSkeleton />;
  if (status === 'signedIn') return <Navigate to={location.state?.from ?? '/'} replace />;
  return <Outlet />;
}
