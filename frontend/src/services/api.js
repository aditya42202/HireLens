import axios from 'axios';

const runtimeEnv = typeof window !== 'undefined'
  ? { ...(process.env || {}), ...(window.__ENV__ || {}) }
  : { ...(process.env || {}) };
const API_URL = runtimeEnv.REACT_APP_API_URL || runtimeEnv.API_URL || 'https://hirelens-lq3c.onrender.com/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
    
  },
  (error) => Promise.reject(error)
);

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthRequest = requestUrl.startsWith('/auth/');

    if (error.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authService = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  getCurrentUser: () => api.get('/auth/me'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  updateProfile: (data) => api.put('/auth/profile', data),
  logout: () => api.post('/auth/logout'),
};

// Interview Services
export const interviewService = {
  createInterview: (data) => api.post('/interviews', data),
  getInterview: (id) => api.get(`/interviews/${id}`),
  getMyInterviews: () => api.get('/interviews/interviewer/my-interviews'),
  getCandidateInterviews: () => api.get('/interviews/candidate/my-interviews'),
  getAllCandidates: () => api.get('/interviews/candidates'),
  updateInterview: (id, data) => api.put(`/interviews/${id}`, data),
  deleteInterview: (id) => api.delete(`/interviews/${id}`),
  cancelInterview: (id) => api.post(`/interviews/${id}/cancel`),
  completeInterview: (id) => api.post(`/interviews/${id}/complete`),
  joinInterview: (secretLink) => api.post(`/interviews/join/${secretLink}`),
  joinInterviewById: (id) => api.post(`/interviews/${id}/join`),
  acceptInvitation: (id) => api.post(`/interviews/${id}/accept`),
  rejectInvitation: (id) => api.post(`/interviews/${id}/reject`),
  evaluateInterview: (id, candidateId) => api.post(`/interviews/${id}/evaluate`, { candidateId }),
  makeFinalDecision: (id, candidateId, decision, reason) => api.post(`/interviews/${id}/final-decision`, { candidateId, decision, reason }),
  completeWorkflowStage: (id, stage) => api.post(`/interviews/${id}/workflow/${stage}`),
  markInterviewerReady: (id, candidateId) => api.post(`/interviews/${id}/ready`, { candidateId }),
  startInterview: (id, candidateId) => api.post(`/interviews/${id}/start`, { candidateId }),
  heartbeat: (id, sessionId) => api.post(`/interviews/${id}/heartbeat`, { sessionId }),
  submitInterviewQuestion: (id, questionId, data) => api.post(`/interviews/${id}/question/${questionId}/submit`, data),
  leaveInterview: (id) => api.post(`/interviews/${id}/leave`),
  endInterview: (id, candidateId, feedback) => api.post(`/interviews/${id}/end`, { candidateId, feedback }),
};

// Feedback Services
export const feedbackService = {
  submitFeedback: (interviewId, data) =>
    api.post(`/interviews/${interviewId}/feedback`, data),
  getFeedback: (interviewId) => api.get(`/interviews/${interviewId}/feedback`),
};

// Chat Services
export const chatService = {
  sendMessage: (data) => api.post('/chat', data),
  getMessages: (interviewId) => api.get(`/chat/${interviewId}`),
  markAsRead: (interviewId) => api.put(`/chat/${interviewId}/read`),
  deleteMessage: (messageId) => api.delete(`/chat/${messageId}`),
};

// Question Services
export const questionService = {
  createQuestion: (data) => api.post('/questions', data),
  getQuestion: (id) => api.get(`/questions/${id}`),
  getQuestions: (params) => api.get('/questions', { params }),
  updateQuestion: (id, data) => api.put(`/questions/${id}`, data),
  deleteQuestion: (id) => api.delete(`/questions/${id}`),
};

// Submission Services
export const submissionService = {
  submitCode: (data) => api.post('/submissions', data),
  getSubmissions: (params) => api.get('/submissions', { params }),
  executeCode: (submissionId, data) =>
    api.post(`/submissions/${submissionId}/execute`, data),
  getSubmissionDetails: (id) => api.get(`/submissions/${id}`),
};

// Dashboard Services
export const dashboardService = {
  getCandidateDashboard: () => api.get('/dashboard/candidate'),
  getInterviewerDashboard: () => api.get('/dashboard/interviewer'),
  getAdminDashboard: () => api.get('/dashboard/admin'),
};

// Resume Services
export const resumeService = {
  uploadResume: (data) => api.post('/resumes', data),
  getMyResumes: () => api.get('/resumes'),
  getResumeStats: () => api.get('/resumes/stats'),
  getResumeById: (id) => api.get(`/resumes/${id}`),
  deleteResume: (id) => api.delete(`/resumes/${id}`),
};

// Quiz Services
export const quizService = {
  getQuizQuestions: (params) => api.get('/quiz/questions', { params }),
  submitQuizAttempt: (data) => api.post('/quiz/submit', data),
  getCodingProblems: (params) => api.get('/quiz/problems', { params }),
  getCodingProblemById: (id) => api.get(`/quiz/problems/${id}`),
  submitCodingSolution: (problemId, code, language) => 
    api.post(`/quiz/problems/${problemId}/submit`, { code, language }),
  getQuizHistory: (params) => api.get('/quiz/history', { params }),
  getQuizStats: () => api.get('/quiz/stats'),
  // Quiz Management
  createQuiz: (data) => api.post('/quiz/manage', data),
  getAllQuizzes: (params) => api.get('/quiz/manage', { params }),
  getQuizById: (id) => api.get(`/quiz/manage/${id}`),
  updateQuiz: (id, data) => api.put(`/quiz/manage/${id}`, data),
  deleteQuiz: (id) => api.delete(`/quiz/manage/${id}`),
  toggleQuizPublish: (id, isPublished) => api.patch(`/quiz/manage/${id}/publish`, { isPublished }),
  attemptQuiz: (quizId, data) => api.post(`/quiz/manage/${quizId}/attempt`, data),
  getQuizAttempts: (quizId) => api.get(`/quiz/manage/${quizId}/attempts`),
  // Resume Status
  getMyResumeStatus: () => api.get('/quiz/resume-status'),
  getAllResumeStatuses: (params) => api.get('/quiz/resume-status/all', { params }),
  updateResumeStatus: (id, data) => api.put(`/quiz/resume-status/${id}`, data),
  // Dashboard Stats
  getQuizDashboardStats: () => api.get('/quiz/dashboard-stats'),
  // Admin: Get all questions
  getAllQuestions: () => api.get('/quiz/questions/all'),
  // Admin: Delete question
  deleteQuestion: (id) => api.delete(`/quiz/questions/${id}`),
  // Admin: Get all coding problems
  getAllCodingProblems: () => api.get('/quiz/problems/all'),
  // Admin: Create coding problem
  createCodingProblem: (data) => api.post('/quiz/problems', data),
  // Admin: Update coding problem
  updateCodingProblem: (id, data) => api.put(`/quiz/problems/${id}`, data),
  // Admin: Delete coding problem
  deleteCodingProblem: (id) => api.delete(`/quiz/problems/${id}`),
};

// Report Services
export const reportService = {
  getReports: () => api.get('/reports'),
  getMyReport: () => api.get('/reports/my-report'),
  getCandidateReport: (candidateId, interviewId) => api.get(`/reports/${candidateId}`, { params: interviewId ? { interviewId } : {} }),
};

// Interview integrity services
export const integrityService = {
  createSession: (data) => api.post('/integrity/session', data),
  getSessionState: (interviewId, candidateId) =>
    api.get(`/integrity/session/${interviewId}/${candidateId}`),
  logViolation: (data) => api.post('/integrity/violation', data),
  getViolationHistory: (interviewId) => api.get(`/integrity/violations/${interviewId}`),
  submitScore: (data) => api.post('/integrity/score', data),
};

// Admin Services
export const adminService = {
  getAllUsers: (params) => api.get('/admin/users', { params }),
  getUserDetails: (id) => api.get(`/admin/users/${id}`),
  blockUser: (id) => api.post(`/admin/users/${id}/block`),
  unblockUser: (id) => api.post(`/admin/users/${id}/unblock`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  updateUserRole: (id, data) => api.put(`/admin/users/${id}/role`, data),
};

export default api;
