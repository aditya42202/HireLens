import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Award, TrendingUp, Clock, Play, Check, X } from 'lucide-react';
import { dashboardService, interviewService } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { getSocket } from '../services/socket';

const CandidateDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const currentUserId = dashboard?.user?.id || dashboard?.user?._id;

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const handleFinalDecision = async () => {
      try {
        const response = await dashboardService.getCandidateDashboard();
        setDashboard(response.data.data);
        toast.success('The recruiter has posted your interview result.');
      } catch {
        toast.error('Your result is ready, but the dashboard could not refresh.');
      }
    };
    socket?.on('candidate_final_decision', handleFinalDecision);
    return () => socket?.off('candidate_final_decision', handleFinalDecision);
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getCandidateDashboard();
      setDashboard(response.data.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInvitationAction = async (interviewId, action) => {
    try {
      if (action === 'accept') {
        await interviewService.acceptInvitation(interviewId);
        toast.success('Invitation accepted');
      } else {
        await interviewService.rejectInvitation(interviewId);
        toast.success('Invitation declined');
      }

      await fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update invitation');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Welcome, {dashboard?.user?.firstName || 'User'}! 👋
          </h1>
          <p className="text-gray-600">Here's your interview overview</p>
        </motion.div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            {
              icon: Calendar,
              label: 'Upcoming Interviews',
              value: dashboard?.statistics.pendingInterviews || 0,
              color: 'blue',
            },
            {
              icon: Award,
              label: 'Completed',
              value: dashboard?.statistics.completedInterviews || 0,
              color: 'green',
            },
            {
              icon: TrendingUp,
              label: 'Average Rating',
              value: dashboard?.statistics.averageRating || 0,
              color: 'purple',
            },
            {
              icon: Clock,
              label: 'Total Interviews',
              value: dashboard?.statistics.totalInterviews || 0,
              color: 'pink',
            },
          ].map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`bg-white p-6 rounded-xl shadow-md border-l-4 border-${stat.color}-500 hover:shadow-lg transition`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                </div>
                <stat.icon className={`text-${stat.color}-500`} size={32} />
              </div>
            </motion.div>
          ))}
        </div>

        {dashboard?.pendingInvitations?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 p-6 shadow-sm"
          >
            <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Candidate notification</p>
                <h2 className="mt-2 text-2xl font-bold text-gray-900">New interview invitation received</h2>
              </div>
              <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
                {dashboard.pendingInvitations.length} pending action
              </span>
            </div>

            <div className="mb-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-amber-200 bg-white/80 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Step 1</p>
                <p className="mt-2 font-semibold text-gray-900">Interview notified</p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-white/80 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Step 2</p>
                <p className="mt-2 font-semibold text-gray-900">Review in dashboard</p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-white/80 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Step 3</p>
                <p className="mt-2 font-semibold text-gray-900">Accept or decline</p>
              </div>
            </div>

            <div className="space-y-4">
              {dashboard.pendingInvitations.map((interview) => (
                <div key={interview._id} className="flex flex-col gap-4 rounded-lg border border-amber-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{interview.title}</h3>
                    <p className="text-sm text-gray-600">{interview.company} • {interview.position}</p>
                    <p className="mt-2 text-sm text-gray-500">📅 {format(new Date(interview.scheduledDate), 'PPP p')}</p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => handleInvitationAction(interview._id, 'accept')}
                      className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                    >
                      <Check size={16} /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInvitationAction(interview._id, 'reject')}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <X size={16} /> Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-6 shadow-sm"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">AI result</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">Final recommendation and outcome</h2>
            </div>
            <Link
              to="/my-report"
              className="inline-flex items-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              View report
            </Link>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-violet-200 bg-white/80 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Final interview outcome</p>
              <p className="mt-2 text-lg font-bold text-violet-700">{dashboard?.report?.finalDecision && dashboard.report.finalDecision !== 'PENDING' ? dashboard.report.finalDecision : 'Recruiter review pending'}</p>
            </div>
            <div className="rounded-xl border border-violet-200 bg-white/80 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Current status</p>
              <p className="mt-2 text-lg font-bold text-gray-900">{dashboard?.report?.status || 'PENDING'}</p>
            </div>
            <div className="rounded-xl border border-violet-200 bg-white/80 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Next step</p>
              <p className="mt-2 text-lg font-bold text-gray-900">{dashboard?.report?.finalDecision && dashboard.report.finalDecision !== 'PENDING' ? 'Review your result' : 'Interview result pending'}</p>
            </div>
          </div>
          {dashboard?.report?.finalDecisionReason && dashboard.report.finalDecision !== 'PENDING' && (
            <p className="mt-4 text-sm text-gray-700">{dashboard.report.finalDecisionReason}</p>
          )}
        </motion.div>

        {/* Upcoming Interviews */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-md p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Upcoming Interviews</h2>
              {dashboard?.upcomingInterviews?.length > 0 ? (
                <div className="space-y-4">
                  {dashboard.upcomingInterviews.map((interview) => (
                    <div
                      key={interview._id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-gray-900">{interview.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {interview.company} - {interview.position}
                          </p>
                          <p className="text-sm text-gray-500 mt-2">
                            📅 {format(new Date(interview.scheduledDate), 'PPP p')}
                          </p>
                        </div>
                        {interview?.candidates?.some((entry) =>
                          (entry.userId?._id || entry.userId)?.toString() === currentUserId && entry.status === 'accepted'
                        ) ? (
                          <Link
                            to={`/interview/${interview._id}`}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition"
                          >
                            <Play size={16} />
                            <span>Start Interview</span>
                          </Link>
                        ) : (
                          <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">Invitation pending</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No upcoming interviews</p>
              )}
            </motion.div>
          </div>

          {/* Recent Feedback */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-md p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Feedback</h2>
            {dashboard?.feedback?.length > 0 ? (
              <div className="space-y-4">
                {dashboard.feedback.slice(0, 3).map((fb) => (
                  <div
                    key={fb._id}
                    className="border border-gray-200 rounded-lg p-3 bg-gradient-to-r from-blue-50 to-purple-50"
                  >
                    <p className="font-semibold text-gray-900 text-sm">{fb.interview.title}</p>
                    <div className="flex items-center mt-2">
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <span key={i}>
                            {i < Math.round(fb.rating.overall) ? '⭐' : '☆'}
                          </span>
                        ))}
                      </div>
                      <span className="text-sm font-semibold text-gray-900 ml-2">
                        {fb.rating.overall}/5
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No feedback yet</p>
            )}
          </motion.div>
        </div>

        {/* Past Interviews */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-md p-6"
        >
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Past Interviews</h2>
          {dashboard?.pastInterviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dashboard.pastInterviews.map((interview) => (
                <div
                  key={interview._id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                >
                  <h3 className="font-semibold text-gray-900">{interview.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{interview.company}</p>
                  <p className="text-sm text-gray-500 mt-2">
                    {format(new Date(interview.scheduledDate), 'PPP')}
                  </p>
                  <div className="mt-3">
                    <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                      Completed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600">No past interviews</p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default CandidateDashboard;
