import React, { useEffect, useState } from 'react';
import { quizService } from '../services/api';
import { Trophy, CheckCircle, XCircle, Clock3, BookOpen, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QuizResult = () => {
  const [attempts, setAttempts] = useState([]);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await quizService.getQuizHistory({ quizType: 'quiz' });
        const data = response?.data?.data?.attempts || [];
        setAttempts(data);
        if (data.length > 0) {
          setSelectedAttempt(data[0]);
        }
      } catch (error) {
        console.error('Failed to fetch quiz history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!attempts.length || !selectedAttempt) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white rounded-xl shadow-md p-8 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No quiz attempts yet</h2>
            <p className="text-gray-600 mb-6">Attend a recruiter quiz to see your result here.</p>
            <button
              onClick={() => navigate('/practice')}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700"
            >
              Go to Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  const latest = selectedAttempt;
  const percentage = latest.totalPoints ? Math.round((latest.score / latest.totalPoints) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Quiz Report</h1>
            <p className="text-gray-600 mt-1">Your latest quiz performance</p>
          </div>
          <button
            onClick={() => navigate('/practice')}
            className="inline-flex items-center gap-2 text-gray-700 bg-white border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-100"
          >
            <ArrowLeft size={16} />
            Back to Quiz
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center text-green-600 mb-2">
              <Trophy size={18} className="mr-2" />
              <span className="text-sm font-medium">Score</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{latest.score}/{latest.totalPoints}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center text-blue-600 mb-2">
              <CheckCircle size={18} className="mr-2" />
              <span className="text-sm font-medium">Correct</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{latest.correctAnswers}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center text-red-600 mb-2">
              <XCircle size={18} className="mr-2" />
              <span className="text-sm font-medium">Wrong</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{latest.totalQuestions - latest.correctAnswers}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center text-purple-600 mb-2">
              <Clock3 size={18} className="mr-2" />
              <span className="text-sm font-medium">Percentage</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{percentage}%</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            {latest.quiz?.title || 'Quiz Result'}
          </h2>
          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full">{latest.quiz?.category || 'General'}</span>
            <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full">{latest.quiz?.difficulty || 'Medium'}</span>
            <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full">{latest.totalQuestions} Questions</span>
            <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full">{Math.floor((latest.timeSpent || 0) / 60)}m { (latest.timeSpent || 0) % 60 }s</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-5">Question Review</h3>
          <div className="space-y-5">
            {latest.questions?.map((item, index) => {
              const question = item.question;
              const options = question?.options || [];
              const selectedOption = item.selectedAnswer;
              const isCorrect = item.isCorrect;

              return (
                <div key={index} className={`rounded-xl border p-4 ${isCorrect ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <p className="font-semibold text-gray-900">Q{index + 1}. {question?.question || 'Question'}</p>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {options.map((option, optionIndex) => {
                      const isSelected = selectedOption === optionIndex;
                      const isRightAnswer = option.isCorrect;

                      let optionClass = 'border-gray-200 bg-white text-gray-700';
                      if (isRightAnswer) optionClass = 'border-green-200 bg-green-100 text-green-800';
                      if (isSelected && !isRightAnswer) optionClass = 'border-red-200 bg-red-100 text-red-800';

                      return (
                        <div key={optionIndex} className={`border rounded-lg px-3 py-2 ${optionClass}`}>
                          <span className="font-medium">{String.fromCharCode(65 + optionIndex)}.</span> {option.text}
                          {isSelected && <span className="ml-2 text-xs font-semibold">Your answer</span>}
                          {isRightAnswer && <span className="ml-2 text-xs font-semibold">Correct answer</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizResult;
