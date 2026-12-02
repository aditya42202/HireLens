import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Trash2, Edit, Eye, EyeOff, Clock, 
  CheckCircle, Users, BarChart3, BookOpen,
  Save, X, Code
} from 'lucide-react';
import { quizService } from '../../services/api';
import toast from 'react-hot-toast';

const QuizManagement = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [, setQuestions] = useState([]);
  const [problems, setProblems] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showProblemModal, setShowProblemModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [editingProblem, setEditingProblem] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [activeTab, setActiveTab] = useState('quizzes');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState(null);

  // Quiz form state
  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    instructions: '',
    category: 'javascript',
    difficulty: 'medium',
    timer: 30,
    totalMarks: 100,
    passingMarks: 35,
    isPublished: false,
    allowMultipleAttempts: false,
    questions: [],
  });

  // Question form state
  const [questionForm, setQuestionForm] = useState({
    question: '',
    options: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
    ],
    category: 'javascript',
    difficulty: 'medium',
    explanation: '',
    points: 10,
  });

  // Coding Problem form state
  const [problemForm, setProblemForm] = useState({
    title: '',
    description: '',
    category: 'arrays',
    difficulty: 'easy',
    constraints: '',
    examples: [{ input: '', output: '', explanation: '' }],
    starterCode: { javascript: '', python: '', java: '' },
    testCases: [{ input: '', expectedOutput: '', isHidden: false }],
    hints: [],
    solution: '',
  });

  const fetchStats = React.useCallback(async () => {
    try {
      const res = await quizService.getQuizDashboardStats();
      if (res.data?.data?.stats) {
        setStats(res.data.data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setStats({
        totalQuizzes: quizzes.length,
        publishedQuizzes: quizzes.filter((q) => q.isPublished).length,
        totalQuestions: quizzes.reduce((sum, q) => sum + (q.questions?.length || 0), 0),
        attemptedCandidates: 0,
      });
    }
  }, [quizzes]);

  useEffect(() => {
    fetchQuizzes();
    fetchStats();
    fetchAllQuestions();
    fetchAllProblems();
  }, [fetchStats]);

  const fetchAllQuestions = async () => {
    try {
      const res = await quizService.getAllQuestions();
      setQuestions(res.data?.data?.questions || []);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    }
  };

  const fetchAllProblems = async () => {
    try {
      const res = await quizService.getAllCodingProblems();
      setProblems(res.data?.data?.problems || []);
    } catch (error) {
      console.error('Failed to fetch problems:', error);
    }
  };

  const handleSaveProblem = async () => {
    try {
      if (!problemForm.title.trim() || !problemForm.description.trim()) {
        toast.error('Problem title and description are required');
        return;
      }

      const problemData = {
        ...problemForm,
        title: problemForm.title.trim(),
        description: problemForm.description.trim(),
        constraints: problemForm.constraints.split('\n').filter(c => c.trim()),
        examples: problemForm.examples.filter(e => e.input && e.output),
        testCases: problemForm.testCases.filter(t => t.input && t.expectedOutput),
        hints: problemForm.hints.filter(h => h.trim()),
      };
      
      if (editingProblem) {
        await quizService.updateCodingProblem(editingProblem._id, problemData);
        toast.success('Problem updated successfully');
      } else {
        await quizService.createCodingProblem(problemData);
        toast.success('Problem created successfully');
      }
      setShowProblemModal(false);
      setEditingProblem(null);
      setProblemForm({
        title: '',
        description: '',
        category: 'arrays',
        difficulty: 'easy',
        constraints: '',
        examples: [{ input: '', output: '', explanation: '' }],
        starterCode: { javascript: '', python: '', java: '' },
        testCases: [{ input: '', expectedOutput: '', isHidden: false }],
        hints: [],
        solution: '',
      });
      fetchAllProblems();
    } catch (error) {
      console.error('Failed to save coding problem:', error.response?.data || error);
      toast.error(error.response?.data?.message || 'Failed to save problem');
    }
  };

  const handleDeleteProblem = async (problemId) => {
    if (!window.confirm('Are you sure you want to delete this problem?')) return;
    try {
      await quizService.deleteCodingProblem(problemId);
      toast.success('Problem deleted successfully');
      fetchAllProblems();
    } catch (error) {
      toast.error('Failed to delete problem');
    }
  };

  const handleEditProblem = (problem) => {
    setEditingProblem(problem);
    setProblemForm({
      title: problem.title || '',
      description: problem.description || '',
      category: problem.category || 'arrays',
      difficulty: problem.difficulty || 'easy',
      constraints: problem.constraints?.join('\n') || '',
      examples: problem.examples?.length ? problem.examples : [{ input: '', output: '', explanation: '' }],
      starterCode: problem.starterCode || { javascript: '', python: '', java: '' },
      testCases: problem.testCases?.length ? problem.testCases : [{ input: '', expectedOutput: '', isHidden: false }],
      hints: problem.hints || [],
      solution: problem.solution || '',
    });
    setShowProblemModal(true);
  };

  const fetchQuizzes = async () => {
    try {
      const res = await quizService.getAllQuizzes();
      console.log('Quizzes response:', res.data);
      setQuizzes(res.data.data.quizzes || []);
    } catch (error) {
      console.error('Failed to fetch quizzes:', error.response?.data || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAttempts = async (quizId) => {
    try {
      const res = await quizService.getQuizAttempts(quizId);
      setAttempts(res.data.data.attempts || []);
    } catch (error) {
      console.error('Failed to fetch attempts');
    }
  };

  const handleSaveQuiz = async () => {
    try {
      if (!quizForm.title?.trim()) {
        toast.error('Quiz title is required');
        return;
      }
      if (!quizForm.category) {
        toast.error('Quiz category is required');
        return;
      }
      if (quizForm.questions.length === 0) {
        toast.error('Add at least one question before saving the quiz');
        return;
      }

      if (editingQuiz) {
        await quizService.updateQuiz(editingQuiz._id, quizForm);
        toast.success('Quiz updated successfully');
      } else {
        await quizService.createQuiz(quizForm);
        toast.success('Quiz created successfully');
      }
      setShowModal(false);
      setEditingQuiz(null);
      setQuizForm({
        title: '',
        description: '',
        instructions: '',
        category: 'javascript',
        difficulty: 'medium',
        timer: 30,
        totalMarks: 100,
        passingMarks: 35,
        isPublished: false,
        allowMultipleAttempts: false,
        questions: [],
      });
      fetchQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save quiz');
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    try {
      await quizService.deleteQuiz(quizId);
      toast.success('Quiz deleted successfully');
      fetchQuizzes();
    } catch (error) {
      toast.error('Failed to delete quiz');
    }
  };

  const handleTogglePublish = async (quiz) => {
    try {
      const response = await quizService.toggleQuizPublish(quiz._id, !quiz.isPublished);
      toast.success(response?.data?.message || (quiz.isPublished ? 'Quiz unpublished' : 'Quiz published'));
      fetchQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update quiz status');
    }
  };

  const handleAddQuestion = () => {
    if (!questionForm.question || questionForm.options.filter(o => o.text).length < 2) {
      toast.error('Please add at least 2 options and a question');
      return;
    }
    setQuizForm({
      ...quizForm,
      questions: [...quizForm.questions, { ...questionForm, _id: Date.now() }],
    });
    setQuestionForm({
      question: '',
      options: [
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
      ],
      category: 'javascript',
      difficulty: 'medium',
      explanation: '',
      points: 10,
    });
  };

  const handleRemoveQuestion = (index) => {
    setQuizForm({
      ...quizForm,
      questions: quizForm.questions.filter((_, i) => i !== index),
    });
  };

  const handleEditQuiz = (quiz) => {
    setEditingQuiz(quiz);
    setQuizForm({
      title: quiz.title,
      description: quiz.description || '',
      category: quiz.category,
      difficulty: quiz.difficulty,
      timer: quiz.timer,
      totalMarks: quiz.totalMarks,
      isPublished: quiz.isPublished,
      allowMultipleAttempts: quiz.allowMultipleAttempts,
      questions: quiz.questions || [],
    });
    setShowModal(true);
  };

  const handleViewAttempts = (quiz) => {
    setSelectedQuiz(quiz);
    fetchAttempts(quiz._id);
    setActiveTab('attempts');
  };

  const categories = [
    { id: 'javascript', name: 'JavaScript', icon: '📜' },
    { id: 'python', name: 'Python', icon: '🐍' },
    { id: 'java', name: 'Java', icon: '☕' },
    { id: 'react', name: 'React', icon: '⚛️' },
    { id: 'nodejs', name: 'Node.js', icon: '🟢' },
    { id: 'sql', name: 'SQL', icon: '🗄️' },
    { id: 'data-structures', name: 'Data Structures', icon: '📊' },
    { id: 'algorithms', name: 'Algorithms', icon: '🔢' },
    { id: 'system-design', name: 'System Design', icon: '🏗️' },
    { id: 'general', name: 'General', icon: '📚' },
  ];

  const difficulties = ['easy', 'medium', 'hard'];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-5xl font-black tracking-[-0.06em] text-[#1f2937]">Quiz Management</h1>
            <p className="mt-2 text-[1.05rem] text-[#4b5563]">Create and manage quizzes for candidates</p>
          </div>
          <button
            onClick={() => {
              setEditingQuiz(null);
              setQuizForm({
                title: '',
                description: '',
                instructions: '',
                category: 'javascript',
                difficulty: 'medium',
                timer: 30,
                totalMarks: 100,
                passingMarks: 35,
                isPublished: false,
                allowMultipleAttempts: false,
                questions: [],
              });
              setShowModal(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3 text-lg font-semibold text-white shadow-[0_12px_28px_rgba(99,102,241,0.32)] transition hover:brightness-110"
          >
            <Plus size={20} />
            Create Quiz
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Quizzes</p>
                <p className="text-2xl font-bold text-gray-800">{quizzes.length}</p>
              </div>
              <div className="p-3 bg-indigo-100 rounded-lg">
                <BookOpen className="text-indigo-600" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Published</p>
                <p className="text-2xl font-bold text-gray-800">
                  {quizzes.filter(q => q.isPublished).length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="text-green-600" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Questions</p>
                <p className="text-2xl font-bold text-gray-800">
                  {quizzes.reduce((sum, q) => sum + (q.questions?.length || 0), 0)}
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <BarChart3 className="text-blue-600" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Candidates</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats?.totalAttempts || 0}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="text-purple-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('quizzes')}
              className={`px-6 py-4 font-medium transition ${
                activeTab === 'quizzes'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <BookOpen size={18} className="inline mr-2" />
              All Quizzes
            </button>
            <button
              onClick={() => setActiveTab('problems')}
              className={`px-6 py-4 font-medium transition ${
                activeTab === 'problems'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Code size={18} className="inline mr-2" />
              Coding Problems
            </button>
            <button
              onClick={() => setActiveTab('attempts')}
              className={`px-6 py-4 font-medium transition ${
                activeTab === 'attempts'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users size={18} className="inline mr-2" />
              {selectedQuiz ? `Attempts: ${selectedQuiz.title}` : 'Select a quiz to view attempts'}
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'quizzes' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.map((quiz) => (
                  <motion.div
                    key={quiz._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition"
                  >
                    <div className="p-5">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-semibold text-lg text-gray-800">{quiz.title}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          quiz.isPublished
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {quiz.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {quiz.description || 'No description'}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs">
                          {quiz.category}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          quiz.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                          quiz.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {quiz.difficulty}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {quiz.timer} min
                        </span>
                        <span>{quiz.questions?.length || 0} questions</span>
                        <span>{quiz.totalMarks} marks</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditQuiz(quiz)}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                        >
                          <Edit size={14} />
                          Edit
                        </button>
                        <button
                          onClick={() => handleTogglePublish(quiz)}
                          className={`flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg transition ${
                            quiz.isPublished
                              ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                              : 'bg-green-100 text-green-700 hover:bg-green-200'
                          }`}
                        >
                          {quiz.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                          {quiz.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          onClick={() => handleViewAttempts(quiz)}
                          className="flex items-center justify-center px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                        >
                          <Users size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteQuiz(quiz._id)}
                          className="flex items-center justify-center px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {quizzes.length === 0 && !isLoading && (
                  <div className="col-span-full text-center py-12">
                    <BookOpen className="mx-auto text-gray-300 mb-4" size={48} />
                    <p className="text-gray-500">No quizzes created yet</p>
                  </div>
                )}
              </div>
            ) : activeTab === 'problems' ? (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-semibold">Coding Problems</h3>
                  <button
                    onClick={() => {
                      setEditingProblem(null);
                      setProblemForm({
                        title: '',
                        description: '',
                        category: 'arrays',
                        difficulty: 'easy',
                        constraints: '',
                        examples: [{ input: '', output: '', explanation: '' }],
                        starterCode: { javascript: '', python: '', java: '' },
                        testCases: [{ input: '', expectedOutput: '', isHidden: false }],
                        hints: [],
                        solution: '',
                      });
                      setShowProblemModal(true);
                    }}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
                  >
                    <Plus size={18} />
                    Add Problem
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {problems.map((problem) => (
                    <motion.div
                      key={problem._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition"
                    >
                      <div className="p-5">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-semibold text-lg text-gray-800">{problem.title}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            problem.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                            problem.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {problem.difficulty}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                          {problem.description || 'No description'}
                        </p>
                        <div className="flex flex-wrap gap-2 mb-4">
                          <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs">
                            {problem.category}
                          </span>
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                            {problem.testCases?.length || 0} test cases
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditProblem(problem)}
                            className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                          >
                            <Edit size={14} />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProblem(problem._id)}
                            className="flex items-center justify-center px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {problems.length === 0 && !isLoading && (
                    <div className="col-span-full text-center py-12">
                      <Code className="mx-auto text-gray-300 mb-4" size={48} />
                      <p className="text-gray-500">No coding problems created yet</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div>
                {selectedQuiz ? (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">
                      Attempts for: {selectedQuiz.title}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-4 font-semibold text-gray-600">Candidate</th>
                            <th className="text-left py-3 px-4 font-semibold text-gray-600">Score</th>
                            <th className="text-left py-3 px-4 font-semibold text-gray-600">Correct</th>
                            <th className="text-left py-3 px-4 font-semibold text-gray-600">Time</th>
                            <th className="text-left py-3 px-4 font-semibold text-gray-600">Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attempts.map((attempt, index) => (
                            <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4">
                                {attempt.user?.firstName} {attempt.user?.lastName}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`font-semibold ${
                                  (attempt.score / attempt.totalPoints) * 100 >= 70
                                    ? 'text-green-600'
                                    : (attempt.score / attempt.totalPoints) * 100 >= 40
                                    ? 'text-yellow-600'
                                    : 'text-red-600'
                                }`}>
                                  {attempt.score}/{attempt.totalPoints}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                {attempt.correctAnswers}/{attempt.totalQuestions}
                              </td>
                              <td className="py-3 px-4">
                                {Math.floor(attempt.timeSpent / 60)}m {attempt.timeSpent % 60}s
                              </td>
                              <td className="py-3 px-4 text-gray-500">
                                {new Date(attempt.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                          {attempts.length === 0 && (
                            <tr>
                              <td colSpan="5" className="text-center py-8 text-gray-500">
                                No attempts yet for this quiz
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Users className="mx-auto text-gray-300 mb-4" size={48} />
                    <p className="text-gray-500">Select a quiz to view attempts</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create/Edit Quiz Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                <h2 className="text-xl font-semibold">
                  {editingQuiz ? 'Edit Quiz' : 'Create New Quiz'}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                {/* Quiz Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quiz Title *
                    </label>
                    <input
                      type="text"
                      value={quizForm.title}
                      onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Enter quiz title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={quizForm.category}
                      onChange={(e) => setQuizForm({ ...quizForm, category: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.icon} {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Difficulty
                    </label>
                    <select
                      value={quizForm.difficulty}
                      onChange={(e) => setQuizForm({ ...quizForm, difficulty: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {difficulties.map((diff) => (
                        <option key={diff} value={diff}>
                          {diff.charAt(0).toUpperCase() + diff.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Timer (minutes)
                    </label>
                    <input
                      type="number"
                      value={quizForm.timer}
                      onChange={(e) => setQuizForm({ ...quizForm, timer: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      min="5"
                      max="120"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total Marks
                    </label>
                    <input
                      type="number"
                      value={quizForm.totalMarks}
                      onChange={(e) => setQuizForm({ ...quizForm, totalMarks: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Passing Marks (%)
                    </label>
                    <input
                      type="number"
                      value={quizForm.passingMarks}
                      onChange={(e) => setQuizForm({ ...quizForm, passingMarks: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      min="0"
                      max="100"
                    />
                  </div>
                  <div className="flex items-center gap-4 pt-6">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={quizForm.isPublished}
                        onChange={(e) => setQuizForm({ ...quizForm, isPublished: e.target.checked })}
                        className="w-4 h-4 text-indigo-600 rounded"
                      />
                      <span className="text-sm text-gray-700">Publish immediately</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={quizForm.allowMultipleAttempts}
                        onChange={(e) => setQuizForm({ ...quizForm, allowMultipleAttempts: e.target.checked })}
                        className="w-4 h-4 text-indigo-600 rounded"
                      />
                      <span className="text-sm text-gray-700">Allow multiple attempts</span>
                    </label>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={quizForm.description}
                    onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows="3"
                    placeholder="Enter quiz description"
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Instructions (optional)
                  </label>
                  <textarea
                    value={quizForm.instructions}
                    onChange={(e) => setQuizForm({ ...quizForm, instructions: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows="2"
                    placeholder="Enter quiz instructions for candidates"
                  />
                </div>

                {/* Add Questions */}
                <div className="border-t border-gray-200 pt-6">
                  <h3 className="text-lg font-semibold mb-4">Add Questions</h3>
                  
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Question *
                      </label>
                      <input
                        type="text"
                        value={questionForm.question}
                        onChange={(e) => setQuestionForm({ ...questionForm, question: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="Enter your question"
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Options * (select correct answer)
                      </label>
                      <div className="space-y-2">
                        {questionForm.options.map((option, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="correctAnswer"
                              checked={option.isCorrect}
                              onChange={() => {
                                const newOptions = questionForm.options.map((o, i) => ({
                                  ...o,
                                  isCorrect: i === index,
                                }));
                                setQuestionForm({ ...questionForm, options: newOptions });
                              }}
                              className="w-4 h-4 text-indigo-600"
                            />
                            <input
                              type="text"
                              value={option.text}
                              onChange={(e) => {
                                const newOptions = [...questionForm.options];
                                newOptions[index].text = e.target.value;
                                setQuestionForm({ ...questionForm, options: newOptions });
                              }}
                              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                              placeholder={`Option ${index + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Explanation (optional)
                      </label>
                      <textarea
                        value={questionForm.explanation}
                        onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        rows="2"
                        placeholder="Explain the correct answer"
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Points
                      </label>
                      <input
                        type="number"
                        value={questionForm.points}
                        onChange={(e) => setQuestionForm({ ...questionForm, points: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        min="1"
                      />
                    </div>

                    <button
                      onClick={handleAddQuestion}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                    >
                      <Plus size={18} />
                      Add Question
                    </button>
                  </div>

                  {/* Added Questions List */}
                  {quizForm.questions.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-gray-700">
                        Questions Added ({quizForm.questions.length})
                      </h4>
                      {quizForm.questions.map((q, index) => (
                        <div key={index} className="flex items-start justify-between bg-white border border-gray-200 rounded-lg p-4">
                          <div className="flex-1">
                            <p className="font-medium text-gray-800">{index + 1}. {q.question}</p>
                            <div className="flex gap-2 mt-2">
                              <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                                {q.category}
                              </span>
                              <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                                {q.points} points
                              </span>
                              <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                                ✓ {Array.isArray(q.options) ? q.options.find(o => o?.isCorrect)?.text || 'No correct answer' : 'No correct answer'}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleRemoveQuestion(index)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Save Button */}
                <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => setShowModal(false)}
                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveQuiz}
                    disabled={!quizForm.title || quizForm.questions.length === 0}
                    className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save size={18} />
                    {editingQuiz ? 'Update Quiz' : 'Create Quiz'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create/Edit Coding Problem Modal */}
      <AnimatePresence>
        {showProblemModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowProblemModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                <h2 className="text-xl font-semibold">
                  {editingProblem ? 'Edit Coding Problem' : 'Create New Coding Problem'}
                </h2>
                <button
                  onClick={() => setShowProblemModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Problem Title *
                    </label>
                    <input
                      type="text"
                      value={problemForm.title}
                      onChange={(e) => setProblemForm({ ...problemForm, title: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Enter problem title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={problemForm.category}
                      onChange={(e) => setProblemForm({ ...problemForm, category: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="arrays">Arrays</option>
                      <option value="strings">Strings</option>
                      <option value="linked-lists">Linked Lists</option>
                      <option value="trees">Trees</option>
                      <option value="graphs">Graphs</option>
                      <option value="dynamic-programming">Dynamic Programming</option>
                      <option value="sorting">Sorting</option>
                      <option value="searching">Searching</option>
                      <option value="math">Math</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Difficulty
                    </label>
                    <select
                      value={problemForm.difficulty}
                      onChange={(e) => setProblemForm({ ...problemForm, difficulty: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    value={problemForm.description}
                    onChange={(e) => setProblemForm({ ...problemForm, description: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows="4"
                    placeholder="Describe the problem"
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Constraints (one per line)
                  </label>
                  <textarea
                    value={problemForm.constraints}
                    onChange={(e) => setProblemForm({ ...problemForm, constraints: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows="3"
                    placeholder="Enter constraints (one per line)"
                  />
                </div>

                {/* Starter Code */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-4">Starter Code</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">JavaScript</label>
                      <textarea
                        value={problemForm.starterCode.javascript}
                        onChange={(e) => setProblemForm({ 
                          ...problemForm, 
                          starterCode: { ...problemForm.starterCode, javascript: e.target.value } 
                        })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                        rows="4"
                        placeholder="// JavaScript starter code"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Python</label>
                      <textarea
                        value={problemForm.starterCode.python}
                        onChange={(e) => setProblemForm({ 
                          ...problemForm, 
                          starterCode: { ...problemForm.starterCode, python: e.target.value } 
                        })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                        rows="4"
                        placeholder="# Python starter code"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Java</label>
                      <textarea
                        value={problemForm.starterCode.java}
                        onChange={(e) => setProblemForm({ 
                          ...problemForm, 
                          starterCode: { ...problemForm.starterCode, java: e.target.value } 
                        })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                        rows="4"
                        placeholder="// Java starter code"
                      />
                    </div>
                  </div>
                </div>

                {/* Test Cases */}
                <div className="mb-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">Test Cases</h3>
                    <button
                      onClick={() => setProblemForm({ 
                        ...problemForm, 
                        testCases: [...problemForm.testCases, { input: '', expectedOutput: '', isHidden: false }] 
                      })}
                      className="text-sm text-indigo-600 hover:text-indigo-700"
                    >
                      + Add Test Case
                    </button>
                  </div>
                  {problemForm.testCases.map((tc, idx) => (
                    <div key={idx} className="flex gap-2 mb-2 items-start">
                      <input
                        type="text"
                        value={tc.input}
                        onChange={(e) => {
                          const newTC = [...problemForm.testCases];
                          newTC[idx].input = e.target.value;
                          setProblemForm({ ...problemForm, testCases: newTC });
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="Input"
                      />
                      <input
                        type="text"
                        value={tc.expectedOutput}
                        onChange={(e) => {
                          const newTC = [...problemForm.testCases];
                          newTC[idx].expectedOutput = e.target.value;
                          setProblemForm({ ...problemForm, testCases: newTC });
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="Expected Output"
                      />
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="checkbox"
                          checked={tc.isHidden}
                          onChange={(e) => {
                            const newTC = [...problemForm.testCases];
                            newTC[idx].isHidden = e.target.checked;
                            setProblemForm({ ...problemForm, testCases: newTC });
                          }}
                          className="w-4 h-4 text-indigo-600 rounded"
                        />
                        Hidden
                      </label>
                    </div>
                  ))}
                </div>

                {/* Solution */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Solution (hidden from candidates)
                  </label>
                  <textarea
                    value={problemForm.solution}
                    onChange={(e) => setProblemForm({ ...problemForm, solution: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                    rows="6"
                    placeholder="Enter solution code"
                  />
                </div>

                {/* Save Button */}
                <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => setShowProblemModal(false)}
                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveProblem}
                    disabled={!problemForm.title || !problemForm.description}
                    className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save size={18} />
                    {editingProblem ? 'Update Problem' : 'Create Problem'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default QuizManagement;