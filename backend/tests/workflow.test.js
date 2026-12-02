const workflowService = require('../src/services/InterviewWorkflowService');
const { applyInterviewState } = require('../src/utils/interviewWorkflow');
const AIService = require('../src/services/aiService');
const AIServiceClass = AIService.AIService;
const Interview = require('../src/models/Interview');
const InterviewSession = require('../src/models/InterviewSession');
const mongoose = require('mongoose');

describe('Interview workflow state handling', () => {
  test('canonicalizes legacy states for workflow transitions', () => {
    expect(workflowService.canonicalState('waiting-room')).toBe('waiting_room');
    expect(workflowService.canonicalState('secure-mode')).toBe('secure_mode');
    expect(workflowService.canonicalState('in-progress')).toBe('active');
  });

  test('supports legacy hyphenated transitions without rejecting them', async () => {
    const interview = {
      currentState: 'scheduled',
      status: 'scheduled',
      stateHistory: [],
      updatedAt: new Date(),
    };

    await expect(
      workflowService.transition(interview, 'waiting-room', {
        action: 'CANDIDATE_JOINED',
      })
    ).resolves.toMatchObject({ target: 'waiting_room' });

    expect(interview.currentState).toBe('waiting_room');
  });

  test('requires interviewer readiness before activating a waiting interview', async () => {
    const interview = {
      currentState: 'waiting_room',
      status: 'waiting_room',
      stateHistory: [],
      updatedAt: new Date(),
    };
    const session = { workflowState: 'waiting_room', lastEventAt: null, lastActiveAt: null };

    await expect(workflowService.transition(interview, 'active', { session, action: 'INTERVIEW_STARTED' })).rejects.toThrow('Invalid transition');
    await expect(workflowService.transition(interview, 'interviewer_ready', { session, action: 'INTERVIEWER_READY' })).resolves.toMatchObject({ target: 'interviewer_ready' });
    await expect(workflowService.transition(interview, 'active', { session, action: 'INTERVIEW_STARTED' })).resolves.toMatchObject({ target: 'active' });
  });

  test('allows an active interview to enter submission when it is ended', async () => {
    const interview = {
      currentState: 'active',
      status: 'active',
      stateHistory: [],
      updatedAt: new Date(),
    };
    const session = { workflowState: 'active', lastEventAt: null, lastActiveAt: null };

    await expect(
      workflowService.transition(interview, 'submitting', { session, action: 'INTERVIEW_SUBMITTING' }),
    ).resolves.toMatchObject({ target: 'submitting' });
  });

  test('normalizes interview state values in the shared workflow helper', () => {
    const interview = {
      status: 'scheduled',
      currentState: 'scheduled',
      stateHistory: [],
      updatedAt: new Date(),
    };

    expect(() => applyInterviewState(interview, 'waiting-room', 'Candidate entered waiting room')).not.toThrow();
    expect(interview.currentState).toBe('waiting_room');
    expect(interview.status).toBe('waiting_room');
  });

  test('defaults scheduled invitations to pending and recruiter-led session start', () => {
    const interview = new Interview({
      title: 'Backend Engineer',
      interviewer: new mongoose.Types.ObjectId(),
      company: 'Example Company',
      position: 'Backend Engineer',
      scheduledDate: new Date(Date.now() + 60_000),
      candidates: [{ userId: new mongoose.Types.ObjectId() }],
    });

    expect(interview.startMode).toBe('interviewer');
    expect(interview.candidates[0].status).toBe('pending');
  });

  test('persists evaluation as a valid interview session status', () => {
    const session = new InterviewSession({
      sessionId: 'test-session',
      interviewId: new mongoose.Types.ObjectId(),
      candidateId: new mongoose.Types.ObjectId(),
      interviewerId: new mongoose.Types.ObjectId(),
      sessionToken: 'test-token',
      status: 'evaluating',
      workflowState: 'evaluating',
    });

    expect(session.validateSync()).toBeUndefined();
  });

  test('requires a configured real AI provider instead of returning mock interview results', async () => {
    const service = new AIServiceClass('mock', { request: jest.fn() });

    await expect(service.generateInterviewFeedback({
      interviewContext: { role: 'Backend Engineer' },
      evidence: [{ id: 'answer-1', source: 'candidate answer', text: 'Explained the event loop.' }],
    })).rejects.toThrow(/real AI provider/i);
  });

  test('returns the provider recommendation with captured evidence citations, without score mapping', async () => {
    const evidence = [{ id: 'answer-1', source: 'candidate answer', text: 'Explained an event-loop tradeoff.' }];
    const providerResult = {
      technicalKnowledge: 93,
      communication: 88,
      problemSolving: 91,
      overallScore: 90,
      confidence: 0.84,
      strengths: ['Explained the event-loop tradeoff with a concrete example.'],
      weaknesses: ['Did not describe a production monitoring approach.'],
      recommendation: 'REVIEW_REQUIRED',
      recommendationReason: 'Monitoring experience was not captured in the interview evidence.',
      summary: 'Strong technical answers with one relevant evidence gap.',
      technicalAssessment: 'Correctly explained event-loop behavior.',
      communicationAssessment: 'The answer was clearly structured.',
      problemSolvingAssessment: 'Compared tradeoffs before reaching a solution.',
      evidence: ['answer-1'],
      insufficientEvidence: false,
    };
    const request = jest.fn().mockResolvedValue({
      data: { choices: [{ message: { content: JSON.stringify(providerResult) } }] },
    });
    const service = new AIServiceClass('openai-compatible', {
      apiKey: 'test-key',
      baseURL: 'https://ai.example/v1',
      model: 'test-model',
      request,
    });

    const result = await service.generateInterviewFeedback({
      interviewContext: { role: 'Backend Engineer' },
      evidence,
    });

    expect(result.recommendation).toBe('REVIEW_REQUIRED');
    expect(result.overallScore).toBe(90);
    expect(result.evidence).toEqual(['answer-1']);
    expect(request).toHaveBeenCalledWith(
      'https://ai.example/v1/chat/completions',
      expect.objectContaining({ model: 'test-model' }),
      expect.objectContaining({ headers: { Authorization: 'Bearer test-key' } }),
    );
  });

  test('rejects AI conclusions that cite evidence not captured for the interview', async () => {
    const providerResult = {
      technicalKnowledge: 40,
      communication: 40,
      problemSolving: 40,
      overallScore: 40,
      confidence: 0.5,
      strengths: [],
      weaknesses: ['Evidence is limited.'],
      recommendation: 'REVIEW_REQUIRED',
      recommendationReason: 'The evidence is limited.',
      summary: 'The evidence is limited.',
      technicalAssessment: 'No evidence.',
      communicationAssessment: 'No evidence.',
      problemSolvingAssessment: 'No evidence.',
      evidence: ['invented-source'],
      insufficientEvidence: true,
    };
    const service = new AIServiceClass('openai-compatible', {
      apiKey: 'test-key',
      request: jest.fn().mockResolvedValue({
        data: { choices: [{ message: { content: JSON.stringify(providerResult) } }] },
      }),
    });

    await expect(service.generateInterviewFeedback({
      interviewContext: {},
      evidence: [{ id: 'candidate-answer', source: 'candidate answer', text: 'A captured answer.' }],
    })).rejects.toThrow(/captured interview evidence/i);
  });
});
