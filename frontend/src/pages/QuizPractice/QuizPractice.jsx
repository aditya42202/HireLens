import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Code, BookOpen, Clock, Play, Trophy, Target, Brain, AlertCircle } from 'lucide-react';
import { quizService } from '../../services/api';
import toast from 'react-hot-toast';
import Editor from '@monaco-editor/react';
import useAuthStore from '../../store/authStore';

const QuizPractice = () => {
  const [activeTab, setActiveTab] = useState('quiz');
  const [questions, setQuestions] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isQuizStarted, setIsQuizStarted] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [problems, setProblems] = useState([]);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [code, setCode] = useState('// Write your solution here\n');
  const [output, setOutput] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuthStore();
  const isCandidate = user?.role === 'candidate';

  useEffect(() => {
    if (selectedProblem) {
      setCode(selectedProblem.starterCode?.javascript || '// Write your solution here\n');
    }
  }, [selectedProblem]);

  const submitQuiz = useCallback(async (finalAnswers) => {
    try {
      const currentQuestions = selectedQuiz?.questions || questions;
      const response = await quizService.submitQuizAttempt({
        quizType: 'quiz',
        questions: finalAnswers,
        timeSpent: (currentQuestions.length * 60) - timeLeft,
      });

      const attempt = response?.data?.data?.attempt;
      if (attempt?.questions) {
        setAnswers(attempt.questions.map((q) => ({
          questionId: q.question?._id || q.question,
          selectedAnswer: q.selectedAnswer,
          isCorrect: Boolean(q.isCorrect),
          timeTaken: q.timeTaken || 0,
        })));
      }

      setShowResults(true);
      toast.success('Quiz submitted successfully!');
    } catch (error) {
      console.error('Submit quiz error:', error);
      setShowResults(true);
      toast.error('Quiz completed but could not save results');
    }
  }, [questions, selectedQuiz, timeLeft]);

  useEffect(() => {
    fetchData();
  }, []);

  // Timer effect
  useEffect(() => {
    let timer;
    if (isQuizStarted && timeLeft > 0 && !showResults) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (answers.length > 0) {
              submitQuiz(answers);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isQuizStarted, timeLeft, showResults, answers, submitQuiz]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [questionsRes, problemsRes, statsRes, quizzesRes] = await Promise.all([
        quizService.getQuizQuestions({ limit: 20 }).catch(e => ({ data: { data: { questions: [] } } })),
        quizService.getCodingProblems().catch(e => ({ data: { data: { problems: [] } } })),
        quizService.getQuizStats().catch(e => ({ data: { data: { stats: null } } })),
        quizService.getAllQuizzes().catch(e => ({ data: { data: { quizzes: [] } } })),
      ]);

      setQuestions(questionsRes.data?.data?.questions || []);
      setProblems(problemsRes.data?.data?.problems || []);
      setStats(statsRes.data?.data?.stats || null);
      setQuizzes(quizzesRes.data?.data?.quizzes || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setError('Failed to load practice data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const categories = [
    { id: 'javascript', name: 'JavaScript', icon: '📜' },
    { id: 'python', name: 'Python', icon: '🐍' },
    { id: 'react', name: 'React', icon: '⚛️' },
    { id: 'nodejs', name: 'Node.js', icon: '🟢' },
    { id: 'sql', name: 'SQL', icon: '🗄️' },
    { id: 'data-structures', name: 'DSA', icon: '📊' },
    { id: 'algorithms', name: 'Algorithms', icon: '🔢' },
  ];

  const startQuiz = async (quiz = null) => {
    if (!isCandidate) {
      toast.error('Only candidates can attend quizzes.');
      return;
    }

    if (!quiz && questions.length === 0) {
      toast.error('No questions available. Please try again later.');
      return;
    }

    let quizToStart = quiz || {
      title: 'Quick Practice',
      questions,
      timer: 30,
    };
    if (quiz) {
      try {
        const response = await quizService.getQuizById(quiz._id);
        quizToStart = response.data?.data?.quiz;
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load quiz questions');
        return;
      }
    }

    if (!quizToStart?.questions?.length) {
      toast.error('This quiz has no questions available.');
      return;
    }

    setSelectedQuiz(quizToStart);
    setIsQuizStarted(true);
    setCurrentQuestion(0);
    setAnswers([]);
    setSelectedAnswer(null);
    setShowResults(false);
    setTimeLeft((quizToStart?.timer || 30) * 60);
  };

  const handleAnswer = (answerIndex) => {
    setSelectedAnswer(answerIndex);
  };

  const nextQuestion = () => {
    if (selectedAnswer === null) {
      toast.error('Please select an answer');
      return;
    }

    const currentQuestions = selectedQuiz?.questions || questions;
    const currentQ = currentQuestions[currentQuestion];

    if (!currentQ) {
      toast.error('Question not found');
      return;
    }

    const newAnswers = [...answers, {
      questionId: currentQ._id,
      selectedAnswer,
      isCorrect: currentQ.options?.[selectedAnswer]?.isCorrect || false,
      timeTaken: 0,
    }];

    setAnswers(newAnswers);
    setSelectedAnswer(null);

    if (currentQuestion < currentQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      submitQuiz(newAnswers);
    }
  };

  const runCode = async () => {
    if (!selectedProblem) {
      toast.error('Please select a problem');
      return;
    }

    setOutput({ loading: true, results: [] });

    try {
      const response = await quizService.submitCodingSolution(
        selectedProblem._id,
        code,
        'javascript'
      );
      setOutput({
        loading: false,
        results: response.data?.data?.results || [],
        passed: response.data?.data?.passed || 0,
        total: response.data?.data?.total || 0,
        score: response.data?.data?.score || 0,
      });
      toast.success('Code executed successfully!');
    } catch (error) {
      setOutput({
        loading: false,
        error: error.response?.data?.message || 'Failed to run code',
        results: [],
        passed: 0,
        total: 0,
        score: 0
      });
      toast.error('Failed to run code');
    }
  };

  const resetQuiz = () => {
    setIsQuizStarted(false);
    setShowResults(false);
    setCurrentQuestion(0);
    setAnswers([]);
    setSelectedAnswer(null);
    setSelectedQuiz(null);
    setTimeLeft(0);
  };

  if (!isCandidate) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white rounded-xl shadow-md p-8 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Quiz access restricted</h2>
            <p className="text-gray-600 mb-4">
              Only candidates can attend quizzes. Recruiters and admins manage quiz creation and reports from the management screen.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
            <h2 className="text-xl font-semibold text-red-700 mb-2">Error Loading Data</h2>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchData}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Quiz Taking View
  if (isQuizStarted && !showResults) {
    const currentQuestions = selectedQuiz?.questions || questions;
    const question = currentQuestions[currentQuestion];

    if (!question) {
      return (
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-4xl mx-auto px-4">
            <div className="bg-white rounded-xl shadow-md p-8 text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">No Questions Available</h2>
              <p className="text-gray-600 mb-4">This quiz doesn't have any questions yet.</p>
              <button
                onClick={resetQuiz}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-xl shadow-md p-8"
          >
            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Question {currentQuestion + 1} of {currentQuestions.length}</span>
                <div className="flex items-center text-red-600">
                  <Clock size={18} className="mr-1" />
                  <span>{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${((currentQuestion + 1) / currentQuestions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Question */}
            <div className="mb-8">
              <span className="text-sm text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                {question?.category}
              </span>
              <h2 className="text-xl font-bold text-gray-900 mt-4">{question?.question}</h2>
            </div>

            {/* Options */}
            <div className="space-y-3 mb-8">
              {question?.options?.map((option, idx) => (
                <div
                  key={idx}
                  onClick={() => handleAnswer(idx)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition ${selectedAnswer === idx
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                    }`}
                >
                  <div className="flex items-center">
                    <div className={`w-6 h-6 rounded-full border-2 mr-3 flex items-center justify-center ${selectedAnswer === idx ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                      }`}>
                      {selectedAnswer === idx && (
                        <div className="w-2 h-2 bg-white rounded-full" />
                      )}
                    </div>
                    <span className="text-gray-700">{option.text}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex justify-between">
              <button
                onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                disabled={currentQuestion === 0}
                className="px-6 py-2 border border-gray-300 rounded-lg disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={nextQuestion}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
              >
                {currentQuestion === currentQuestions.length - 1 ? 'Submit' : 'Next'}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Results View
  if (showResults) {
    const correct = answers.filter(a => a.isCorrect).length;
    const percentage = Math.round((correct / answers.length) * 100);

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-md p-8 text-center"
          >
            <Trophy className="mx-auto h-20 w-20 text-yellow-500 mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Quiz Complete!</h2>
            <p className="text-gray-600 mb-6">Here's your performance</p>

            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-3xl font-bold text-green-600">{correct}</p>
                <p className="text-gray-600">Correct</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-3xl font-bold text-red-600">{answers.length - correct}</p>
                <p className="text-gray-600">Wrong</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-3xl font-bold text-blue-600">{percentage}%</p>
                <p className="text-gray-600">Score</p>
              </div>
            </div>

            <button
              onClick={resetQuiz}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Take Another Quiz
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  // Main View
  const publishedQuizzes = quizzes.filter((quiz) => quiz.isPublished);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Practice Zone</h1>
          <p className="text-gray-600">Sharpen your skills with quizzes and coding challenges</p>
        </motion.div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg shadow-md">
              <div className="flex items-center text-blue-600 mb-2">
                <Target size={20} className="mr-2" />
                <span className="font-semibold">Total Attempts</span>
              </div>
              <p className="text-2xl font-bold">{stats.totalAttempts}</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-md">
              <div className="flex items-center text-green-600 mb-2">
                <Brain size={20} className="mr-2" />
                <span className="font-semibold">Avg Score</span>
              </div>
              <p className="text-2xl font-bold">{stats.averageScore}%</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-md">
              <div className="flex items-center text-purple-600 mb-2">
                <BookOpen size={20} className="mr-2" />
                <span className="font-semibold">Quizzes</span>
              </div>
              <p className="text-2xl font-bold">{stats.quizAttempts}</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-md">
              <div className="flex items-center text-orange-600 mb-2">
                <Code size={20} className="mr-2" />
                <span className="font-semibold">Coding</span>
              </div>
              <p className="text-2xl font-bold">{stats.codingAttempts}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setActiveTab('quiz')}
            className={`flex items-center px-6 py-3 rounded-lg transition ${activeTab === 'quiz'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
          >
            <BookOpen size={20} className="mr-2" />
            Quiz Practice
          </button>
          <button
            onClick={() => setActiveTab('coding')}
            className={`flex items-center px-6 py-3 rounded-lg transition ${activeTab === 'coding'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
          >
            <Code size={20} className="mr-2" />
            Coding Challenges
          </button>
        </div>

        {/* Quiz Tab */}
        {activeTab === 'quiz' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Available Quizzes</h2>
                <p className="text-gray-600 mb-6">
                  Select a quiz to test your knowledge or start a quick practice.
                </p>

                {/* Published Quizzes List */}
                {publishedQuizzes.length > 0 ? (
                  <div className="space-y-3 mb-6">
                    {publishedQuizzes.map((quiz) => (
                      <div
                        key={quiz._id}
                        className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition cursor-pointer"
                        onClick={() => startQuiz(quiz)}
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-semibold text-gray-900">{quiz.title}</h3>
                            <p className="text-sm text-gray-500">{quiz.category} • {quiz.difficulty}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">{quiz.questions?.length || 0} questions</p>
                            <p className="text-xs text-gray-500">{quiz.timer} min</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 mb-6">
                    <p className="text-gray-500">No published quizzes available</p>
                  </div>
                )}

                {questions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startQuiz()}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition"
                  >
                    Start Quick Practice ({questions.length} questions)
                  </button>
                )}

                <div className="border-t border-gray-200 pt-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Quiz Access</h3>
                  <p className="text-gray-600 mb-4">
                    Candidates can attend the published recruiter quiz and review their own score afterwards.
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {categories.map((cat) => (
                      <span
                        key={cat.id}
                        className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium"
                      >
                        {cat.icon} {cat.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="font-bold text-gray-900 mb-4">How it Works</h3>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <div className="bg-blue-100 rounded-full p-2 mr-3">
                      <span className="text-blue-600 font-bold">1</span>
                    </div>
                    <div>
                      <p className="font-medium">Select Category</p>
                      <p className="text-sm text-gray-500">Choose a topic to test</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="bg-blue-100 rounded-full p-2 mr-3">
                      <span className="text-blue-600 font-bold">2</span>
                    </div>
                    <div>
                      <p className="font-medium">Answer Questions</p>
                      <p className="text-sm text-gray-500">Multiple choice format</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="bg-blue-100 rounded-full p-2 mr-3">
                      <span className="text-blue-600 font-bold">3</span>
                    </div>
                    <div>
                      <p className="font-medium">Get Results</p>
                      <p className="text-sm text-gray-500">View your performance</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Coding Tab */}
        {activeTab === 'coding' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Problems</h2>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {problems.map((problem) => (
                    <div
                      key={problem._id}
                      onClick={() => {
                        setSelectedProblem(problem);
                        setOutput(null);
                      }}
                      className={`p-3 rounded-lg border-2 cursor-pointer transition ${selectedProblem?._id === problem._id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-900">{problem.title}</span>
                        <span className={`text-xs px-2 py-1 rounded ${problem.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                          problem.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                          {problem.difficulty}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{problem.category}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              {selectedProblem ? (
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">{selectedProblem.title}</h2>
                      <span className={`text-sm px-2 py-1 rounded ${selectedProblem.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                        selectedProblem.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                        {selectedProblem.difficulty}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-600 mb-4">{selectedProblem.description}</p>

                  {selectedProblem.examples?.map((ex, idx) => (
                    <div key={idx} className="bg-gray-50 p-4 rounded-lg mb-4">
                      <p className="font-medium mb-2">Example {idx + 1}</p>
                      <div className="text-sm">
                        <p><span className="font-medium">Input:</span> {ex.input}</p>
                        <p><span className="font-medium">Output:</span> {ex.output}</p>
                      </div>
                    </div>
                  ))}

                  <div className="mb-4">
                    <Editor
                      height="300px"
                      defaultLanguage="javascript"
                      value={code}
                      onChange={(value) => setCode(value || '')}
                      theme="vs-dark"
                    />
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={runCode}
                      className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center"
                    >
                      <Play size={18} className="mr-2" />
                      Run Code
                    </button>
                  </div>

                  {output && (
                    <div className="mt-4 bg-gray-900 p-4 rounded-lg">
                      <p className="text-white font-medium mb-2">Output:</p>
                      {output.loading ? (
                        <p className="text-gray-400">Running...</p>
                      ) : output.error ? (
                        <p className="text-red-400">{output.error}</p>
                      ) : (
                        <div>
                          <p className="text-green-400">
                            {output.passed}/{output.total} test cases passed
                          </p>
                          <p className="text-white">Score: {output.score}%</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-md p-6 text-center py-12">
                  <Code className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                  <p className="text-gray-500">Select a problem to start coding</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default QuizPractice;