import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, CheckCircle2, TrendingUp, CalendarClock } from "lucide-react";
import { dashboardService } from "../services/api";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { getSocket } from "../services/socket";

const InterviewerDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const handleCandidateResponse = async (responseEvent) => {
      try {
        const response = await dashboardService.getInterviewerDashboard();
        setDashboard(response.data.data);
        toast.success(`Candidate ${responseEvent.status} the interview invitation.`);
      } catch {
        toast.error('Candidate response received, but the dashboard could not refresh.');
      }
    };
    socket?.on("candidate_response", handleCandidateResponse);
    return () => socket?.off("candidate_response", handleCandidateResponse);
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getInterviewerDashboard();
      setDashboard(response.data.data);
    } catch (error) {
      toast.error("Failed to load dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  const stats = [
    {
      label: "Scheduled",
      value: dashboard?.statistics?.scheduledCount ?? 0,
      icon: CalendarClock,
      accent: "text-violet-600",
      iconWrap: "bg-violet-100",
      border: "border-violet-400",
    },
    {
      label: "Total Candidates",
      value: dashboard?.statistics?.totalCandidates ?? 0,
      icon: Users,
      accent: "text-purple-600",
      iconWrap: "bg-purple-100",
      border: "border-purple-400",
    },
    {
      label: "Completed",
      value: dashboard?.statistics?.completedCount ?? 0,
      icon: CheckCircle2,
      accent: "text-emerald-600",
      iconWrap: "bg-emerald-100",
      border: "border-emerald-400",
    },
    {
      label: "Total Interviews",
      value: dashboard?.statistics?.totalInterviews ?? 0,
      icon: TrendingUp,
      accent: "text-pink-500",
      iconWrap: "bg-pink-100",
      border: "border-pink-400",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] px-4 py-6 text-[#111827] md:px-8">
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-start justify-between gap-6"
        >
          <div>
            <h1 className="text-[3.2rem] font-black tracking-[-0.06em] text-[#1f2937] md:text-[4rem]">
              Welcome, {dashboard?.user?.firstName || "User"}!{" "}
              <span className="inline-block">👋</span>
            </h1>
            <p className="mt-3 text-[1.05rem] text-[#4b5563]">
              Manage your interviews and candidates
            </p>
          </div>
        </motion.div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className={`rounded-[22px] border border-[#e5e7eb] bg-white p-5 shadow-[0_18px_30px_rgba(17,24,39,0.04)] ${stat.border}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[1.05rem] font-medium text-[#4b5563]">
                      {stat.label}
                    </p>
                    <p className="mt-3 text-[2.6rem] font-bold tracking-[-0.06em] text-[#111827]">
                      {stat.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-[18px] ${stat.iconWrap}`}
                  >
                    <Icon className={`h-8 w-8 ${stat.accent}`} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <section className="mt-8 rounded-[22px] border border-[#e5e7eb] bg-white p-6 shadow-[0_18px_30px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">
                Live schedule
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#111827]">
                Scheduled interviews
              </h2>
            </div>
            <Link
              to="/create-interview"
              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              Create Interview
            </Link>
          </div>
          {dashboard?.scheduledInterviews?.length ? (
            <div className="mt-5 space-y-3">
              {dashboard.scheduledInterviews.map((interview) => (
                <div
                  key={interview._id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {interview.title}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {interview.company} · {interview.position}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {new Date(
                        interview.scheduledAt || interview.scheduledDate,
                      ).toLocaleString()}{" "}
                      · {interview.candidates?.length || 0} candidate(s)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {interview.candidates?.map((assignment) => {
                        const candidate = assignment.userId;
                        const candidateId = candidate?._id || candidate;
                        const candidateName = candidate?.firstName
                          ? `${candidate.firstName} ${candidate.lastName || ''}`.trim()
                          : 'Candidate';
                        return (
                          <span key={candidateId} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700">
                            {candidateName}: {assignment.status}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <Link
                    to={`/interview/${interview._id}`}
                    className="inline-flex items-center justify-center rounded-lg border border-violet-200 px-4 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50"
                  >
                    Open interview room
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm text-slate-500">
              No scheduled interviews.
            </p>
          )}
        </section>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 rounded-[22px] border border-[#e5e7eb] bg-white p-6 shadow-[0_18px_30px_rgba(17,24,39,0.04)]"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">
                Decision board
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#111827]">
                AI recommendation & final decision
              </h2>
            </div>
            <a
              href="/candidate-reports"
              className="inline-flex items-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              Review reports
            </a>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-violet-700">
                AI verdict
              </p>
              <p className="mt-2 text-lg font-bold text-violet-800">
                {dashboard?.recentFeedback?.[0]?.recommendation ||
                  "No completed evaluation"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                Candidate status
              </p>
              <p className="mt-2 text-lg font-bold text-slate-800">
                {dashboard?.recentFeedback?.[0]?.finalDecision || "PENDING"}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                Outcome
              </p>
              <p className="mt-2 text-lg font-bold text-emerald-800">
                {dashboard?.statistics?.reportsReady ?? 0} report(s) ready
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default InterviewerDashboard;
