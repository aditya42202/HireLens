import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Video, Award, Settings } from 'lucide-react';
import { dashboardService } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getAdminDashboard();
      setDashboard(response.data.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setIsLoading(false);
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
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Platform statistics and management</p>
        </motion.div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          {[
            {
              icon: Users,
              label: 'Total Users',
              value: dashboard?.statistics.totalUsers || 0,
              color: 'blue',
            },
            {
              icon: Users,
              label: 'Candidates',
              value: dashboard?.statistics.candidates || 0,
              color: 'green',
            },
            {
              icon: Settings,
              label: 'Interviewers',
              value: dashboard?.statistics.interviewers || 0,
              color: 'purple',
            },
            {
              icon: Video,
              label: 'Interviews',
              value: dashboard?.statistics.totalInterviews || 0,
              color: 'orange',
            },
            {
              icon: Award,
              label: 'Avg Rating',
              value: dashboard?.statistics.averageRating || 0,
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

        {/* Users and Interviews Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Users */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-md p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Users</h2>
            {dashboard?.recentUsers?.length > 0 ? (
              <div className="space-y-3">
                {dashboard.recentUsers.map((user) => (
                  <div
                    key={user._id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                  >
                    <h3 className="font-semibold text-gray-900">
                      {user.firstName} {user.lastName}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">{user.email}</p>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        {user.role}
                      </span>
                      <span className="text-xs text-gray-500">
                        {format(new Date(user.createdAt), 'PPP')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No recent users</p>
            )}
          </motion.div>

          {/* Recent Interviews */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-md p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Interviews</h2>
            {dashboard?.recentInterviews?.length > 0 ? (
              <div className="space-y-3">
                {dashboard.recentInterviews.map((interview) => (
                  <div
                    key={interview._id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                  >
                    <h3 className="font-semibold text-gray-900">{interview.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      By {interview.interviewer.firstName} {interview.interviewer.lastName}
                    </p>
                    <div className="flex justify-between items-center mt-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        interview.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {interview.status}
                      </span>
                      <span className="text-xs text-gray-500">
                        {interview.candidates.length} candidates
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No recent interviews</p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
