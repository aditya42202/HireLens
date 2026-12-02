const crypto = require('crypto');
const InterviewSession = require('../models/InterviewSession');
const InterviewQuestionAttempt = require('../models/InterviewQuestionAttempt');
const InterviewAuditLog = require('../models/InterviewAuditLog');

const LEGACY_STATE_MAP = {
  'waiting-room': 'waiting_room',
  'secure-mode': 'secure_mode',
  'in-progress': 'active',
  'identity-verification': 'identity_verification',
};

const VALID_TRANSITIONS = {
  draft: ['scheduled', 'cancelled'],
  scheduled: ['waiting_room', 'waiting', 'cancelled'],
  waiting: ['precheck', 'cancelled'],
  waiting_room: ['precheck', 'interviewer_ready', 'cancelled'],
  precheck: ['identity_verification', 'cancelled'],
  identity_verification: ['consent', 'cancelled'],
  consent: ['secure_mode', 'cancelled'],
  secure_mode: ['waiting_room', 'cancelled'],
  interviewer_ready: ['active', 'cancelled'],
  active: ['question_active', 'submitting', 'paused', 'disconnected', 'terminated'],
  question_active: ['submitting', 'paused', 'disconnected', 'terminated'],
  submitting: ['evaluating', 'paused', 'disconnected', 'terminated'],
  evaluating: ['question_active', 'completed', 'terminated'],
  paused: ['active', 'terminated', 'cancelled'],
  disconnected: ['active', 'terminated'],
  completed: [],
  terminated: [],
  cancelled: [],
};

const canonicalState = (state) => LEGACY_STATE_MAP[state] || state || 'draft';

const assertTransition = (from, to) => {
  const source = canonicalState(from);
  const target = canonicalState(to);
  if (!VALID_TRANSITIONS[source] || !VALID_TRANSITIONS[source].includes(target)) {
    const error = new Error(`Invalid transition: ${source} -> ${target}`);
    error.status = 409;
    throw error;
  }
  return { source, target };
};

const transition = async (interview, toState, { session = null, userId = null, role = null, action, metadata = {} } = {}) => {
  const aggregateSource = canonicalState(interview.currentState || interview.status);
  const sessionSource = canonicalState(session?.workflowState);
  const sourceState = session && sessionSource !== aggregateSource ? aggregateSource : (session?.workflowState || aggregateSource);
  const { source, target } = assertTransition(sourceState, toState);
  const now = new Date();
  if (session) {
    session.workflowState = target;
    session.lastEventAt = now;
    session.lastActiveAt = now;
  }
  interview.currentState = target;
  interview.status = target;
  interview.stateHistory = interview.stateHistory || [];
  interview.stateHistory.push({ state: target, changedAt: now, reason: action });
  interview.updatedAt = now;

  if (interview._id) {
    await InterviewAuditLog.create({ eventId: crypto.randomUUID(), interviewId: interview._id, sessionId: session?._id || null, userId, role, fromState: source, toState: target, action, metadata, serverTimestamp: now });
  }

  return { source, target };
};

const getWindow = (interview) => {
  const scheduledAt = new Date(interview.scheduledAt || interview.scheduledDate);
  const earlyJoinStart = new Date(scheduledAt.getTime() - Number(interview.allowedEarlyJoinWindow ?? 10) * 60000);
  const endAt = new Date(scheduledAt.getTime() + Number(interview.duration || 60) * 60000);
  return { scheduledAt, earlyJoinStart, endAt };
};

const requireCandidate = (interview, userId) => {
  const entry = interview.candidates.find((candidate) => candidate.userId?.toString() === userId);
  if (!entry) { const error = new Error('You are not assigned to this interview'); error.status = 403; throw error; }
  if (['rejected', 'cancelled', 'completed'].includes(entry.status)) {
    const error = new Error('This interview assignment is no longer available');
    error.status = 403;
    throw error;
  }
  return entry;
};

const getOrCreateSession = async (interview, candidateId) => {
  let session = await InterviewSession.findOne({ interviewId: interview._id, candidateId }).sort({ createdAt: -1 });
  if (session && (!session.rejoinAllowed || ['completed', 'terminated'].includes(session.status))) { const error = new Error('This interview session is no longer available'); error.status = 409; throw error; }
  if (!session) {
    session = await InterviewSession.create({ sessionId: crypto.randomUUID(), interviewId: interview._id, candidateId, interviewerId: interview.interviewer, status: 'created', workflowState: 'waiting', sessionToken: crypto.randomBytes(24).toString('hex'), rejoinAllowed: true, integrityScore: 100, duration: interview.duration });
  }
  session.connectionStatus = 'ACTIVE';
  session.lastHeartbeatAt = new Date();
  session.lastActiveAt = new Date();
  return session;
};

const releaseQuestion = async (interview, session, order = 0) => {
  const question = [...(interview.questions || [])].sort((a, b) => a.order - b.order)[order];
  if (!question) return null;
  const attempt = await InterviewQuestionAttempt.findOneAndUpdate(
    { interviewId: interview._id, sessionId: session._id, order: question.order },
    { $setOnInsert: { interviewId: interview._id, sessionId: session._id, candidateId: session.candidateId, questionId: question.questionId, order: question.order, status: 'active', startedAt: new Date() } },
    { upsert: true, new: true }
  );
  session.currentQuestionOrder = question.order;
  session.currentQuestionId = question.questionId;
  return { questionId: question.questionId, order: question.order, attemptId: attempt._id };
};

module.exports = { VALID_TRANSITIONS, canonicalState, assertTransition, transition, getWindow, requireCandidate, getOrCreateSession, releaseQuestion };