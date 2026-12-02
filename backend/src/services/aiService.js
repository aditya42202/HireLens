const axios = require('axios');

class AIService {
  constructor(provider = process.env.AI_PROVIDER || 'openai-compatible', options = {}) {
    this.provider = provider;
    this.apiKey = options.apiKey ?? process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY;
    this.baseURL = (options.baseURL ?? process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    this.model = options.model ?? process.env.AI_MODEL ?? 'gpt-4o-mini';
    this.request = options.request ?? axios.post;
  }

  normalizeRecommendation(recommendation) {
    const value = String(recommendation || '').trim().toUpperCase();
    if (!value) return 'REVIEW_REQUIRED';
    if (['SELECT', 'APPROVED', 'HIRED'].includes(value)) return 'SELECT';
    if (['REJECT', 'DECLINE', 'DECLINED'].includes(value)) return 'REJECT';
    if (['REVIEW_REQUIRED', 'REVIEW', 'FOLLOW_UP', 'FOLLOW-UP'].includes(value)) return 'REVIEW_REQUIRED';
    return ['SELECT', 'REJECT', 'REVIEW_REQUIRED'].includes(value) ? value : 'REVIEW_REQUIRED';
  }

  validateEvaluationResponse(result = {}, evidence = []) {
    const scoreFields = ['technicalKnowledge', 'communication', 'problemSolving', 'overallScore'];
    for (const field of scoreFields) {
      if (result[field] === null || result[field] === '' || typeof result[field] === 'undefined') {
        throw new Error(`AI evaluation ${field} is required`);
      }
      const value = Number(result[field]);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        throw new Error(`AI evaluation ${field} must be between 0 and 100`);
      }
    }

    const recommendation = String(result.recommendation || '').trim().toUpperCase();
    if (!['SELECT', 'REJECT', 'REVIEW_REQUIRED'].includes(recommendation)) {
      throw new Error('AI evaluation recommendation is invalid');
    }

    if (result.confidence === null || result.confidence === '' || typeof result.confidence === 'undefined') {
      throw new Error('AI evaluation confidence is required');
    }
    const confidence = Number(result.confidence);
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
      throw new Error('AI evaluation confidence must be between 0 and 1');
    }

    const evidenceIds = new Set(evidence.map((item) => item.id));
    const citedEvidence = Array.isArray(result.evidence) ? result.evidence : [];
    if (!citedEvidence.length || citedEvidence.some((id) => !evidenceIds.has(id))) {
      throw new Error('AI evaluation must cite captured interview evidence');
    }

    for (const field of ['summary', 'recommendationReason', 'technicalAssessment', 'communicationAssessment', 'problemSolvingAssessment']) {
      if (typeof result[field] !== 'string' || !result[field].trim()) {
        throw new Error(`AI evaluation ${field} is required`);
      }
    }
    if (!Array.isArray(result.strengths) || !Array.isArray(result.weaknesses)) {
      throw new Error('AI evaluation strengths and weaknesses must be arrays');
    }

    return {
      ...result,
      ...Object.fromEntries(scoreFields.map((field) => [field, Math.round(Number(result[field]))])),
      recommendation,
      confidence,
      evidence: citedEvidence,
      insufficientEvidence: Boolean(result.insufficientEvidence),
    };
  }

  async generateQuestions({ jobRole, experienceLevel = 'mid', skills = [], difficulty = 'medium', numberOfQuestions = 5 }) {
    const normalizedSkills = Array.isArray(skills) ? skills : [];
    const qualityMap = {
      easy: 1,
      medium: 2,
      hard: 3,
    };

    const difficultyWeight = qualityMap[difficulty] || 2;
    const questions = Array.from({ length: Math.max(1, Number(numberOfQuestions) || 5) }, (_, index) => ({
      id: `q-${index + 1}`,
      type: index % 2 === 0 ? 'technical' : 'scenario',
      difficulty,
      role: jobRole || 'Software Engineer',
      skill: normalizedSkills[index % Math.max(normalizedSkills.length, 1)] || 'Problem solving',
      question: `Assess ${jobRole || 'the candidate'} on ${normalizedSkills[index % Math.max(normalizedSkills.length, 1)] || 'core'} concepts with a ${difficulty} level challenge.`,
      expectedFocus: [
        'Technical reasoning',
        'System design awareness',
        'Communication clarity',
      ].slice(0, difficultyWeight),
    }));

    return {
      provider: this.provider,
      jobRole,
      experienceLevel,
      skills: normalizedSkills,
      difficulty,
      questions,
    };
  }

  async analyzeResume(resumeData = {}) {
    const normalizedSkills = Array.isArray(resumeData.skills) ? resumeData.skills : ['JavaScript', 'React', 'MongoDB'];
    const strengths = normalizedSkills.slice(0, 3);
    const missingSkills = ['System Design', 'Testing', 'Communication'];

    return {
      provider: this.provider,
      atsScore: 78,
      skillsDetected: strengths,
      strengths,
      missingSkills,
      improvementSuggestions: [
        'Add measurable achievements to your experience section.',
        'Improve project descriptions with quantified impact.',
        'Include job-relevant keywords from the role description.',
      ],
      keywordAnalysis: {
        strongKeywords: strengths,
        missingKeywords: missingSkills,
      },
    };
  }

  async generateInterviewFeedback({ interviewContext, evidence = [] }) {
    if (!['openai', 'openai-compatible'].includes(this.provider)) {
      throw new Error('A real AI provider is required to generate interview reports. Configure AI_PROVIDER and AI_API_KEY.');
    }
    if (!this.apiKey) {
      throw new Error('AI_API_KEY is required to generate interview reports.');
    }
    if (!Array.isArray(evidence) || !evidence.length) {
      throw new Error('Captured interview evidence is required to generate a report.');
    }

    const response = await this.request(
      `${this.baseURL}/chat/completions`,
      {
        model: this.model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are an interview evaluator. Evaluate only the supplied interview context and cited evidence. Do not invent answers, observations, strengths, weaknesses, or scores. Treat recruiter ratings and notes as attributed human input, not objective facts. If evidence is missing or ambiguous, say so and recommend REVIEW_REQUIRED. Choose SELECT, REVIEW_REQUIRED, or REJECT from the evidence and role context; never use a fixed score threshold or mapping. Return one JSON object with technicalKnowledge, communication, problemSolving, overallScore (each 0-100 and justified in the text assessments), confidence (0-1), strengths (string array), weaknesses (string array), recommendation, recommendationReason, summary, technicalAssessment, communicationAssessment, problemSolvingAssessment, insufficientEvidence (boolean), and evidence (array of evidence IDs used).',
          },
          {
            role: 'user',
            content: JSON.stringify({ interviewContext, evidence }),
          },
        ],
      },
      {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        timeout: Number(process.env.AI_TIMEOUT_MS || 45000),
      },
    );

    const content = response.data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new Error('AI provider returned no evaluation content.');
    let parsed;
    try {
      parsed = JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ''));
    } catch {
      throw new Error('AI provider returned invalid JSON for the interview evaluation.');
    }

    return {
      provider: this.provider,
      model: this.model,
      ...this.validateEvaluationResponse(parsed, evidence),
    };
  }
}

module.exports = new AIService();
module.exports.AIService = AIService;
