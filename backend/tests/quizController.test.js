const {
  calculateQuizAttemptResult,
  sanitizeQuestionForCandidate,
  toggleQuizPublish,
  getQuizById,
} = require('../src/controllers/quizController/quizController');

describe('Quiz answer evaluation', () => {
  test('calculates correct answers and score from the server-side question data', () => {
    const questions = [
      { questionId: 'q1', selectedAnswer: 2, timeTaken: 5 },
      { questionId: 'q2', selectedAnswer: 0, timeTaken: 10 },
    ];

    const questionMap = new Map([
      [
        'q1',
        {
          _id: 'q1',
          points: 10,
          options: [
            { text: 'A', isCorrect: false },
            { text: 'B', isCorrect: false },
            { text: 'C', isCorrect: true },
          ],
        },
      ],
      [
        'q2',
        {
          _id: 'q2',
          points: 20,
          options: [
            { text: 'X', isCorrect: true },
            { text: 'Y', isCorrect: false },
          ],
        },
      ],
    ]);

    const result = calculateQuizAttemptResult(questions, questionMap);

    expect(result.correctAnswers).toBe(2);
    expect(result.score).toBe(30);
    expect(result.totalPoints).toBe(30);
    expect(result.processedQuestions[0].isCorrect).toBe(true);
    expect(result.processedQuestions[1].isCorrect).toBe(true);
  });

  test('sanitizes candidate quiz questions while keeping the option text visible', () => {
    const question = {
      _id: 'q1',
      question: 'What is 2 + 2?',
      options: [
        { text: '3', isCorrect: false },
        { text: '4', isCorrect: true },
        { text: '5', isCorrect: false },
      ],
      category: 'javascript',
      difficulty: 'easy',
      explanation: 'Because 2 + 2 = 4',
      points: 10,
    };

    const sanitized = sanitizeQuestionForCandidate(question);

    expect(sanitized.options).toEqual([
      { text: '3' },
      { text: '4' },
      { text: '5' },
    ]);
    expect(sanitized.options[1]).not.toHaveProperty('isCorrect');
    expect(sanitized.question).toBe('What is 2 + 2?');
  });

  test('rejects publish actions when the publish state is missing or invalid', async () => {
    const req = {
      params: { id: 'quiz-123' },
      body: {},
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    await toggleQuizPublish(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringMatching(/publish/i),
      })
    );
  });

  test('does not expose unpublished quizzes to candidates', async () => {
    const findById = jest.spyOn(require('../src/models/Quiz/Quiz').QuizManagement, 'findById').mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      then: (resolve) => resolve({ _id: 'quiz-123', isPublished: false, questions: [] }),
    });
    const req = { params: { id: 'quiz-123' }, userRole: 'candidate' };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    await getQuizById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: 'Quiz not found' })
    );
    findById.mockRestore();
  });

  test('returns populated question text and options for a candidate', async () => {
    const QuizManagement = require('../src/models/Quiz/Quiz').QuizManagement;
    const query = {
      populate: jest.fn().mockReturnThis(),
      then: (resolve) => resolve({
        _id: 'quiz-123',
        isPublished: true,
        questions: [{
          _id: 'question-123',
          question: 'What is 2 + 2?',
          options: [{ text: '4', isCorrect: true }],
          category: 'javascript',
        }],
      }),
    };
    const findById = jest.spyOn(QuizManagement, 'findById').mockReturnValue(query);
    const req = { params: { id: 'quiz-123' }, userRole: 'candidate' };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    await getQuizById(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        quiz: expect.objectContaining({
          questions: [{
            _id: 'question-123',
            question: 'What is 2 + 2?',
            options: [{ text: '4' }],
            category: 'javascript',
            difficulty: undefined,
            explanation: undefined,
            points: undefined,
          }],
        }),
      }),
    }));
    findById.mockRestore();
  });
});
