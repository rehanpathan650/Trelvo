import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext';
import FullScreenLoader from '../components/ui/FullScreenLoader';

export function ProtectedRoute({ allow: role }) {
  const { user, booting } = useAuth();
  const location = useLocation();

  if (booting) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // Wrong role? Send them to their own home instead of a dead end.
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />;

  return <Outlet />;
}

export function GuestRoute() {
  const { user, booting } = useAuth();
  if (booting) return <FullScreenLoader />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return <Outlet />;
}
