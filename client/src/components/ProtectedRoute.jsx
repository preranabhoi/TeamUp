import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "./LoadingSpinner";

/**
 * Protects private routes: redirects unauthenticated users to /login.
 */
export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, sessionExpired } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner message="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={sessionExpired ? "/login?expired=true" : "/login"}
        state={{ from: location }}
        replace
      />
    );
  }

  return children;
};

/**
 * Redirects already-authenticated users away from /login and /register.
 */
export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
