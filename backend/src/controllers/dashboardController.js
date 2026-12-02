const User = require('../models/User');
const Interview = require('../models/Interview');
const Feedback = require('../models/Feedback');
const Report = require('../models/Report');
const { formatResponse } = require('../utils/helpers');

exports.getCandidateDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    const now = new Date();
    const assignedInterviews = await Interview.find({ 'candidates.userId': req.userId })
      .populate('interviewer', 'firstName lastName company')
      .sort({ scheduledAt: 1, scheduledDate: 1 });

    const getCandidateStatus = (interview) => interview.candidates.find(
      (entry) => entry.userId?.toString() === req.userId
    )?.status;

    const isUpcoming = (interview) => {
      const scheduledTime = new Date(interview.scheduledAt || interview.scheduledDate);
      const workflowState = interview.currentState || interview.status;
      const activeStates = ['waiting', 'precheck', 'identity_verification', 'consent', 'secure_mode', 'waiting_room', 'interviewer_ready', 'active', 'question_active', 'submitting', 'evaluating', 'paused', 'disconnected'];
      const scheduledEnd = new Date(scheduledTime.getTime() + Number(interview.duration || 60) * 60000);
      return scheduledTime >= now || (activeStates.includes(workflowState) && scheduledEnd >= now);
    };

    const isAvailableAssignment = (interview) => {
      const candidateStatus = getCandidateStatus(interview);
      return isUpcoming(interview)
        && !['cancelled', 'completed', 'rejected'].includes(candidateStatus)
        && !['cancelled', 'completed', 'terminated'].includes(interview.status);
    };

    const upcomingInterviews = assignedInterviews
      .filter(isAvailableAssignment)
      .slice(0, 5);

    const pendingInvitations = assignedInterviews
      .filter((interview) => isAvailableAssignment(interview) && getCandidateStatus(interview) === 'pending')
      .slice(0, 10);

    const acceptedInterviews = assignedInterviews
      .filter((interview) => isAvailableAssignment(interview) && ['accepted', 'assigned', 'scheduled'].includes(getCandidateStatus(interview)))
      .slice(0, 10);

    // Get past interviews
    const pastInterviews = assignedInterviews
      .filter((interview) => interview.status === 'completed')
      .sort((first, second) => new Date(second.scheduledDate) - new Date(first.scheduledDate))
      .slice(0, 10);

    // Get feedback
    const feedback = await Feedback.find({ candidate: req.userId })
      .populate('interview', 'title')
      .sort({ createdAt: -1 });
    const report = await Report.findOne({ candidateId: req.userId }).sort({ generatedAt: -1, updatedAt: -1 }).lean();

    // Calculate statistics
    const totalInterviews = await Interview.countDocuments({
      'candidates.userId': req.userId,
    });

    const completedInterviews = pastInterviews.length;
    const averageRating = feedback.length > 0
      ? (feedback.reduce((sum, f) => sum + (f.rating.overall || 0), 0) / feedback.length).toFixed(2)
      : 'N/A';

    res.status(200).json(
      formatResponse(true, 'Dashboard retrieved successfully', {
        user,
        upcomingInterviews,
        pendingInvitations,
        acceptedInterviews,
        pastInterviews,
        feedback,
        report: report ? {
          recommendation: report.finalDecision === 'PENDING' ? 'PENDING' : report.recommendation,
          finalDecision: report.finalDecision || 'PENDING',
          finalDecisionReason: report.finalDecisionReason || null,
          status: report.finalDecision || 'PENDING',
        } : null,
        statistics: {
          totalInterviews,
          completedInterviews,
          averageRating,
          pendingInterviews: upcomingInterviews.length,
          pendingInvitations: pendingInvitations.length,
        },
      })
    );
  } catch (error) {
    console.error('Get candidate dashboard error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch dashboard'));
  }
};

exports.getInterviewerDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    const allInterviews = await Interview.find({ interviewer: req.userId })
      .populate('candidates.userId', 'firstName lastName email')
      .sort({ createdAt: -1 });

    const now = new Date();
    const liveStates = ['waiting', 'precheck', 'identity_verification', 'consent', 'secure_mode', 'waiting_room', 'interviewer_ready', 'active', 'question_active', 'submitting', 'evaluating', 'paused', 'disconnected', 'in-progress'];
    const isLiveAndUnexpired = (interview) => {
      const scheduledAt = new Date(interview.scheduledAt || interview.scheduledDate);
      const expiresAt = new Date(scheduledAt.getTime() + Number(interview.duration || 60) * 60000);
      return liveStates.includes(interview.currentState || interview.status) && expiresAt >= now;
    };
    const scheduledInterviews = allInterviews.filter((interview) =>
      (interview.status === 'scheduled' && new Date(interview.scheduledAt || interview.scheduledDate) > now)
      || isLiveAndUnexpired(interview),
    );
    const inProgressInterviews = allInterviews.filter(isLiveAndUnexpired);
    const completedInterviews = allInterviews.filter((interview) => (interview.currentState || interview.status) === 'completed');
    const reportsReady = await require('../models/Report').countDocuments({
      interviewId: { $in: completedInterviews.map((item) => item._id) },
    });

    const recentFeedback = await Feedback.find({ interviewer: req.userId })
      .populate('candidate', 'firstName lastName email')
      .populate('interview', 'title position')
      .sort({ createdAt: -1 })
      .limit(10);

    const candidateIds = [...new Set(allInterviews.flatMap((interview) => interview.candidates.map((candidate) => candidate.userId?._id?.toString()).filter(Boolean)))];
    const totalCandidates = candidateIds.length;
    const recommendedCandidates = recentFeedback.filter((item) => ['hire', 'Recommended', 'recommended'].includes(item.recommendation)).length;

    res.status(200).json(
      formatResponse(true, 'Dashboard retrieved successfully', {
        user,
        scheduledInterviews,
        inProgressInterviews,
        completedInterviews,
        recentFeedback,
        candidateReports: recentFeedback.map((item) => ({
          _id: item.candidate?._id,
          candidateName: `${item.candidate?.firstName || ''} ${item.candidate?.lastName || ''}`.trim(),
          email: item.candidate?.email,
          position: item.interview?.position || 'Open Position',
          recommendation: item.recommendation || 'pending',
          overallScore: Math.round(((item.rating?.overall || 0) / 5) * 100),
        })),
        statistics: {
          totalInterviews: allInterviews.length,
          totalCandidates,
          completedCount: completedInterviews.length,
          scheduledCount: scheduledInterviews.length,
          recommendedCandidates,
          pendingInterviews: scheduledInterviews.length,
          reportsReady,
        },
      })
    );
  } catch (error) {
    console.error('Get interviewer dashboard error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch dashboard'));
  }
};

exports.getAdminDashboard = async (req, res) => {
  try {
    // User statistics
    const totalUsers = await User.countDocuments();
    const candidates = await User.countDocuments({ role: 'candidate' });
    const interviewers = await User.countDocuments({
      role: { $in: ['interviewer', 'recruiter'] },
    });

    // Interview statistics
    const totalInterviews = await Interview.countDocuments();
    const completedInterviews = await Interview.countDocuments({ status: 'completed' });
    const scheduledInterviews = await Interview.countDocuments({ status: 'scheduled' });

    // Recent activity
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);
    const recentInterviews = await Interview.find()
      .populate('interviewer', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10);

    // Average interview rating
    const allFeedback = await Feedback.find();
    const averageRating = allFeedback.length > 0
      ? (allFeedback.reduce((sum, f) => sum + (f.rating.overall || 0), 0) / allFeedback.length).toFixed(2)
      : 0;

    res.status(200).json(
      formatResponse(true, 'Admin dashboard retrieved successfully', {
        statistics: {
          totalUsers,
          candidates,
          interviewers,
          totalInterviews,
          completedInterviews,
          scheduledInterviews,
          averageRating,
        },
        recentUsers,
        recentInterviews,
      })
    );
  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch dashboard'));
  }
};
