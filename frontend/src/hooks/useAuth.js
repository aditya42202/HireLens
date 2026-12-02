import { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';

const useAuth = () => {
  const { user, token, login, logout, signup } = useAuthStore();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    setIsAuthenticated(!!token && !!user);
  }, [token, user]);

  const normalizedRole = user?.role === 'recruiter' ? 'interviewer' : user?.role;

  return {
    user,
    token,
    isAuthenticated,
    login,
    logout,
    signup,
    isCandidate: normalizedRole === 'candidate',
    isInterviewer: normalizedRole === 'interviewer',
    isRecruiter: normalizedRole === 'interviewer',
    isAdmin: normalizedRole === 'admin',
  };
};

export default useAuth;

