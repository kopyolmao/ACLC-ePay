import { Navigate } from 'react-router-dom';
import { authService } from '../services/api';

function ProtectedRoute({ children, role, allowMustChange = false }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (!allowMustChange && localStorage.getItem('mustChangePassword') === 'true') {
    return <Navigate to="/change-password" replace />;
  }

  const currentRole = authService.getCurrentUser().role?.toLowerCase();
  if (role && currentRole !== role.toLowerCase()) {
    return <Navigate to={currentRole === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  return children;
}

export default ProtectedRoute;
