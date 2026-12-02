const normalizeRole = (role) => {
  const value = String(role || '').trim().toLowerCase();
  if (!value) return 'candidate';
  if (value === 'recruiter') return 'interviewer';
  return value;
};

export const getNavItems = (user) => {
  if (!user) {
    return [
      { label: 'Login', to: '/login' },
      { label: 'Sign Up', to: '/signup' },
    ];
  }

  const normalizedRole = normalizeRole(user.role);
  const dashboardLink =
    normalizedRole === 'candidate'
      ? '/dashboard/candidate'
      : normalizedRole === 'interviewer'
        ? user.role === 'recruiter'
          ? '/dashboard/recruiter'
          : '/dashboard/interviewer'
        : normalizedRole === 'admin'
          ? '/dashboard/admin'
          : '/';

  switch (normalizedRole) {
    case 'candidate':
      return [
        { label: 'Dashboard', to: dashboardLink },
        { label: 'Resume', to: '/resume-checker' },
        { label: 'Interview', to: '/dashboard/candidate' },
        { label: 'My Report', to: '/my-report' },
        { label: 'Quiz', to: '/practice' },
        { label: 'My Quiz Report', to: '/my-quiz-report' },
        { label: 'Profile', to: '/profile' },
      ];
    case 'interviewer':
      return [
        { label: 'Dashboard', to: dashboardLink },
        { label: 'Candidates', to: '/candidate-reports' },
        { label: 'Interviews', to: '/create-interview' },
        { label: 'Quiz Management', to: '/quiz-management' },
        { label: 'Profile', to: '/profile' },
      ];
    case 'admin':
      return [
        { label: 'Dashboard', to: dashboardLink },
        { label: 'Quiz Management', to: '/quiz-management' },
        { label: 'Practice', to: '/practice' },
        { label: 'Profile', to: '/profile' },
      ];
    default:
      return [{ label: 'Dashboard', to: dashboardLink }];
  }
};
