import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, TrendingUp, Eye } from 'lucide-react';
import { reportService } from '../services/api';
import toast from 'react-hot-toast';

const getRecommendationClass = (recommendation) => {
  const normalized = (recommendation || '').toLowerCase();
  if (normalized.includes('reject')) return 'bg-red-100 text-red-700';
  if (normalized.includes('select')) return 'bg-green-100 text-green-700';
  if (normalized.includes('review')) return 'bg-yellow-100 text-yellow-700';
  return 'bg-gray-100 text-gray-700';
};

const CandidateReports = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [recommendationFilter, setRecommendationFilter] = useState('all');

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await reportService.getReports();
      const result = response?.data?.data?.reports || response?.data?.reports || [];
      setReports(result);
    } catch (error) {
      console.error('Failed to load candidate reports:', error);
      toast.error(error?.response?.data?.message || 'Failed to load candidate reports');
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const nameMatches = `${report.candidateName || ''}`.toLowerCase().includes(search.toLowerCase());
      const statusMatches = statusFilter === 'all' || report.status === statusFilter;
      const recommendationMatches = recommendationFilter === 'all' || report.recommendation === recommendationFilter;
      return nameMatches && statusMatches && recommendationMatches;
    }).sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0));
  }, [reports, search, statusFilter, recommendationFilter]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] px-4 py-8 md:px-8">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">Overview</p>
            <h1 className="mt-2 text-4xl font-black tracking-[-0.06em] text-slate-900 md:text-[3.2rem]">Candidate Reports</h1>
            <p className="mt-2 text-base text-slate-600">Review resume, interview, and final candidate evaluation outcomes.</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-3 focus:ring-blue-100 sm:w-64"
              />
            </div>

            <div className="relative">
              <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-11 appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-3 focus:ring-blue-100"
              >
                <option value="all">All Status</option>
                <option value="Completed">Completed</option>
                <option value="Interview Pending">Interview Pending</option>
                <option value="Report Incomplete">Report Incomplete</option>
              </select>
            </div>

            <select
              value={recommendationFilter}
              onChange={(e) => setRecommendationFilter(e.target.value)}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-3 focus:ring-blue-100"
            >
              <option value="all">All Recommendations</option>
              <option value="SELECT">SELECT</option>
              <option value="REVIEW_REQUIRED">REVIEW_REQUIRED</option>
              <option value="REJECT">REJECT</option>
            </select>
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-slate-200 bg-white p-12 text-center shadow-[0_18px_30px_rgba(15,23,42,0.04)]">
            <TrendingUp className="mx-auto mb-4 h-12 w-12 text-slate-300" />
            <h2 className="text-xl font-semibold text-slate-700">No candidate reports match your filters</h2>
            <p className="mt-2 text-sm text-slate-500">Try adjusting the search or recommendation filters.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_30px_rgba(15,23,42,0.04)]">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Candidate</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Email</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Applied Position</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Resume Score</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">ATS Score</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Overall Score</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Status</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Recommendation</th>
                    <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredReports.map((report) => (
                    <tr key={report._id || `${report.candidateId}-${report.email}`} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4 font-semibold text-slate-900">{report.candidateName || 'Candidate'}</td>
                      <td className="px-5 py-4 text-sm text-slate-600">{report.email || 'N/A'}</td>
                      <td className="px-5 py-4 text-sm text-slate-600">{report.appliedPosition || 'Open Position'}</td>
                      <td className="px-5 py-4 text-sm font-medium text-slate-700">{report.resumeScore || 0}%</td>
                      <td className="px-5 py-4 text-sm font-medium text-slate-700">{report.atsScore || 0}%</td>
                      <td className="px-5 py-4 text-sm font-bold text-slate-900">{report.overallScore || 0}%</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {report.status || 'Report Incomplete'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getRecommendationClass(report.recommendation)}`}>
                          {report.recommendation || 'Pending'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => navigate(`/recruiter/interviews/${report.interviewId}/report/${report.candidateId}`)}
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
                        >
                          <Eye size={15} /> View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateReports;
