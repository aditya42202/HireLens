const { interviewFlowSteps } = require('../Home');

describe('interviewFlowSteps', () => {
  it('matches the recruiter-to-candidate interview lifecycle', () => {
    expect(interviewFlowSteps).toHaveLength(11);
    expect(interviewFlowSteps.map((step) => step.title)).toEqual([
      'Recruiter creates interview',
      'Candidate notification',
      'Candidate dashboard',
      'Accept / decline',
      'Live recruiter-candidate interview',
      'Recruiter evaluation',
      'Interview completion',
      'AI report generation',
      'AI recommendation',
      'Recruiter final decision',
      'Candidate result notification',
    ]);
  });
});
