import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const normalizeRole = (role) => {
  const value = String(role || '').trim().toLowerCase();
  if (!value) return 'candidate';
  if (value === 'recruiter') return 'interviewer';
  return value;
};

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const navigate = useNavigate();
  const { user, token } = useAuthStore();

  useEffect(() => {
    if (!token || !user) {
      navigate('/login');
      return;
    }

    if (requiredRole) {
      const allowedRoles = (Array.isArray(requiredRole) ? requiredRole : [requiredRole]).map(normalizeRole);
      if (!allowedRoles.includes(normalizeRole(user.role))) {
        navigate('/');
      }
    }
  }, [token, user, requiredRole, navigate]);

  if (!token || !user) {
    return null;
  }

  if (requiredRole) {
    const allowedRoles = (Array.isArray(requiredRole) ? requiredRole : [requiredRole]).map(normalizeRole);
    if (!allowedRoles.includes(normalizeRole(user.role))) {
      return null;
    }
  }

  return children;
};

export default ProtectedRoute;
