const workflowService = require('../services/InterviewWorkflowService');
const VALID_TRANSITIONS = workflowService.VALID_TRANSITIONS;
const normalizeState = workflowService.canonicalState;

const getStateTransitionError = (from, to) => {
  const normalizedFrom = normalizeState(from);
  const normalizedTo = normalizeState(to);

  try {
    workflowService.assertTransition(normalizedFrom, normalizedTo);
    return null;
  } catch (error) {
    return error.message;
  }
};

const canTransition = (from, to) => {
  if (!from || !to) return false;
  const normalizedFrom = normalizeState(from);
  const normalizedTo = normalizeState(to);
  return !!VALID_TRANSITIONS[normalizedFrom] && VALID_TRANSITIONS[normalizedFrom].includes(normalizedTo);
};

const buildStateHistoryEntry = (state, reason = null) => ({
  state,
  changedAt: new Date(),
  reason,
});

const getInterviewAccessWindow = (interview) => {
  if (!interview) return null;

  const scheduledAt = new Date(interview.scheduledAt || interview.scheduledDate || Date.now());
  const earlyMinutes = Number(interview.allowedEarlyJoinWindow ?? 10);
  const earlyJoinStart = new Date(scheduledAt.getTime() - earlyMinutes * 60 * 1000);
  const interviewEnd = new Date(scheduledAt.getTime() + Number(interview.duration || 60) * 60 * 1000);

  return {
    scheduledAt,
    earlyJoinStart,
    interviewEnd,
    earlyMinutes,
  };
};

const getInterviewAccessStatus = (interview, now = new Date()) => {
  if (!interview) {
    return { allowed: false, code: 'INTERVIEW_NOT_FOUND' };
  }

  if (interview.status === 'cancelled') {
    return { allowed: false, code: 'INTERVIEW_CANCELLED' };
  }

  if (interview.status === 'completed') {
    return { allowed: false, code: 'INTERVIEW_ALREADY_COMPLETED' };
  }

  if (interview.status === 'terminated') {
    return { allowed: false, code: 'INTERVIEW_TERMINATED' };
  }

  const window = getInterviewAccessWindow(interview);
  if (!window) {
    return { allowed: false, code: 'INTERVIEW_NOT_OPEN' };
  }

  if (now < window.earlyJoinStart) {
    return { allowed: false, code: 'INTERVIEW_NOT_OPEN', openAt: window.earlyJoinStart };
  }

  if (now > window.interviewEnd) {
    return { allowed: false, code: 'INTERVIEW_EXPIRED', expiredAt: window.interviewEnd };
  }

  return { allowed: true, code: 'OK', window };
};

const applyInterviewState = (interview, nextState, reason = null) => {
  if (!interview || !nextState) return false;

  const normalizedNextState = normalizeState(nextState);
  const currentState = normalizeState(interview.currentState || interview.status || 'draft');
  const transitionError = getStateTransitionError(currentState, normalizedNextState);
  if (transitionError) {
    throw new Error(transitionError);
  }

  interview.status = normalizedNextState;
  interview.currentState = normalizedNextState;
  interview.stateHistory = interview.stateHistory || [];
  interview.stateHistory.push(buildStateHistoryEntry(normalizedNextState, reason));
  interview.updatedAt = new Date();

  if (normalizedNextState === 'active' && !interview.startedAt) {
    interview.startedAt = new Date();
  }

  if (['completed', 'terminated', 'cancelled'].includes(normalizedNextState) && !interview.endedAt) {
    interview.endedAt = new Date();
  }

  return true;
};

module.exports = {
  VALID_TRANSITIONS,
  canTransition,
  getStateTransitionError,
  getInterviewAccessWindow,
  getInterviewAccessStatus,
  applyInterviewState,
};
