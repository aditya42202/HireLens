const parseJwt = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (e) {
    return null;
  }
};

const isTokenExpired = (token) => {
  const decoded = parseJwt(token);
  if (!decoded) return true;
  return decoded.exp * 1000 < Date.now();
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const formatTime = (date) => {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDateTime = (date) => {
  return `${formatDate(date)} at ${formatTime(date)}`;
};

const timeUntilInterview = (scheduledDate) => {
  const now = new Date();
  const interview = new Date(scheduledDate);
  const diff = interview - now;

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const getDifficultyColor = (difficulty) => {
  switch (difficulty) {
    case 'easy':
      return 'bg-green-100 text-green-800';
    case 'medium':
      return 'bg-yellow-100 text-yellow-800';
    case 'hard':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const normalizeRole = (role) => {
  const value = String(role || '').trim().toLowerCase();
  if (!value) return 'candidate';
  if (value === 'recruiter') return 'interviewer';
  return value;
};

const getDashboardPathForRole = (role) => {
  const value = String(role || '').trim().toLowerCase();

  if (value === 'candidate') return '/dashboard/candidate';
  if (value === 'recruiter') return '/dashboard/recruiter';
  if (value === 'interviewer') return '/dashboard/interviewer';
  if (value === 'admin') return '/dashboard/admin';
  return '/';
};

const getRoleColor = (role) => {
  switch (normalizeRole(role)) {
    case 'candidate':
      return 'bg-blue-100 text-blue-800';
    case 'interviewer':
      return 'bg-purple-100 text-purple-800';
    case 'admin':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getStatusColor = (status) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'in-progress':
      return 'bg-blue-100 text-blue-800';
    case 'scheduled':
      return 'bg-yellow-100 text-yellow-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getRecommendationColor = (recommendation) => {
  switch (recommendation) {
    case 'hire':
      return 'bg-green-100 text-green-800';
    case 'maybe':
      return 'bg-yellow-100 text-yellow-800';
    case 'reject':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export {
  parseJwt,
  isTokenExpired,
  formatDate,
  formatTime,
  formatDateTime,
  timeUntilInterview,
  getDifficultyColor,
  normalizeRole,
  getDashboardPathForRole,
  getRoleColor,
  getStatusColor,
  getRecommendationColor,
};
