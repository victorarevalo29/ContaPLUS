import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';

const RequireRole = ({ roles, children }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const allowedRoles = Array.isArray(roles) && roles.length > 0 ? roles : [];

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default RequireRole;
