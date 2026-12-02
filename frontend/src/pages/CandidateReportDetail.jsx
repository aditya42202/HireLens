import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { reportService, interviewService } from '../services/api';
import toast from 'react-hot-toast';

const ScoreBar = ({ label, value, tone = 'blue' }) => (
  <div className="space-y-2">
    <div className="flex justify-between text-sm text-gray-700">
      <span>{label}</span>
      <span className="font-semibold">{value || 0}%</span>
    </div>
    <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${tone === 'green' ? 'bg-green-500' : tone === 'yellow' ? 'bg-yellow-500' : tone === 'purple' ? 'bg-purple-500' : 'bg-blue-500'}`} style={{ width: `${Math.min(value || 0, 100)}%` }} />
    </div>
  </div>
);

const CandidateReportDetail = ({ isMyReport = false }) => {
  const { candidateId, interviewId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState('PENDING');
  const [decisionReason, setDecisionReason] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const response = isMyReport
          ? await reportService.getMyReport()
          : await reportService.getCandidateReport(candidateId, interviewId);
        const data = response.data.data.report || response.data.data;
        setReport(data);
        setDecision(data?.finalDecision || 'PENDING');
      } catch (error) {
        toast.error('Failed to load candidate report');
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [candidateId, interviewId, isMyReport]);

  const recommendationStyle = useMemo(() => {
    const value = (isMyReport ? report?.finalDecision : report?.recommendation || '').toLowerCase();
    if (value.includes('select')) return 'bg-green-100 text-green-700';
    if (value.includes('review')) return 'bg-yellow-100 text-yellow-700';
    if (value.includes('reject')) return 'bg-red-100 text-red-700';
    return 'bg-gray-100 text-gray-700';
  }, [isMyReport, report]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>;
  }

  if (!report) {
    return <div className="min-h-screen flex items-center justify-center text-gray-600">Report not available.</div>;
  }

  const evidenceList = [...(report.evidence || []), ...(report.questionAnalysis || []).flatMap((item) => item.evidence || []), ...(report.codingAnalysis?.evidence || [])];

  const handleFinalDecision = async () => {
    if (isMyReport || !report?.interviewId || !report?.candidateId) {
      return;
    }

    try {
      setSavingDecision(true);
      const response = await interviewService.makeFinalDecision(
        report.interviewId,
        report.candidateId,
        decision,
        decisionReason,
      );
      const updatedDecision = response?.data?.data?.decision || decision;
      setReport((current) => ({ ...current, finalDecision: updatedDecision, finalDecisionReason: decisionReason || current?.finalDecisionReason }));
      toast.success('Final decision saved successfully');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to save final decision');
    } finally {
      setSavingDecision(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Interview Evaluation Report</h1>
            <p className="text-gray-600 mt-1">{report.candidateName || 'Candidate'} • {report.company || report.job || 'Interview'}</p>
          </div>
          <div className={`px-3 py-2 rounded-full text-sm font-semibold ${recommendationStyle}`}>
            {isMyReport
              ? report.finalDecision && report.finalDecision !== 'PENDING' ? report.finalDecision : 'Recruiter decision pending'
              : report.recommendation || report.aiRecommendation || 'Pending'}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
            <p className="text-sm text-gray-500">Job Role</p>
            <p className="mt-2 text-xl font-bold text-gray-900">{report.job || report.appliedPosition || 'Interview Role'}</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
            <p className="text-sm text-gray-500">Overall Score</p>
            <p className="mt-2 text-xl font-bold text-gray-900">{report.overallScore || 0}/100</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
            <p className="text-sm text-gray-500">Generated</p>
            <p className="mt-2 text-xl font-bold text-gray-900">{report.generatedAt ? new Date(report.generatedAt).toLocaleDateString() : 'N/A'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Performance Summary</h2>
            <div className="space-y-4">
              <ScoreBar label="Overall Score" value={report.overallScore} tone="blue" />
              <ScoreBar label="Technical Assessment" value={report.technicalScore} tone="purple" />
              <ScoreBar label="Problem Solving" value={report.problemSolvingScore} tone="yellow" />
              <ScoreBar label="Communication" value={report.communicationScore} tone="green" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            {isMyReport ? (
              <>
                <h2 className="text-xl font-bold text-gray-900 mb-4">Final recruiter decision</h2>
                <p className="text-2xl font-bold text-gray-900">
                  {report.finalDecision && report.finalDecision !== 'PENDING' ? report.finalDecision : 'Pending recruiter review'}
                </p>
                {report.finalDecisionReason && <p className="mt-3 text-sm text-gray-600">{report.finalDecisionReason}</p>}
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold text-gray-900 mb-4">AI Recommendation</h2>
                <div className="space-y-3">
                  <p className="text-2xl font-bold text-gray-900">{report.recommendation || report.aiRecommendation || 'Pending'}</p>
                  <p className="text-sm text-gray-600">{report.recommendationReason || report.aiSummary || 'No recommendation reason captured.'}</p>
                  <p className="text-sm text-gray-600">Confidence: {(report.recommendationConfidence || report.confidence || 0).toFixed(2)}</p>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 xl:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Strengths</h2>
            <ul className="list-disc list-inside text-gray-700 space-y-2">
              {(report.strengths || []).length ? report.strengths.map((item, index) => <li key={index}>{item}</li>) : <li>No strengths captured.</li>}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Weaknesses</h2>
            <ul className="list-disc list-inside text-gray-700 space-y-2">
              {(report.weaknesses || []).length ? report.weaknesses.map((item, index) => <li key={index}>{item}</li>) : <li>No weaknesses captured.</li>}
            </ul>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 xl:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Technical Assessment</h2>
            <p className="text-gray-700 whitespace-pre-line">{report.technicalAssessment || report.problemSolving || 'No technical assessment available.'}</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Communication Assessment</h2>
            <p className="text-gray-700 whitespace-pre-line">{report.communication || 'No communication assessment available.'}</p>
          </div>
        </div>

        <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Coding Performance</h2>
          <p className="text-gray-700 whitespace-pre-line">{report.codingAnalysis?.executionResult || report.codingAnalysis?.evidence?.join('\n') || 'No coding execution details available.'}</p>
        </div>

        <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Skill Gaps</h2>
          <div className="flex flex-wrap gap-2">
            {(report.skillGaps || []).length ? report.skillGaps.map((skill, index) => (
              <span key={index} className="bg-red-100 text-red-700 text-xs rounded-full px-2.5 py-1">{skill}</span>
            )) : <span className="text-gray-500">No major skill gaps identified.</span>}
          </div>
        </div>

        <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Evidence</h2>
          <ul className="list-disc list-inside text-gray-700 space-y-2">
            {evidenceList.length ? evidenceList.map((entry, index) => <li key={index}>{entry}</li>) : <li>No evidence captured for this evaluation.</li>}
          </ul>
        </div>

        {!isMyReport && report?.interviewId && (
          <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Final Recruiter Decision</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Decision</label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-violet-400"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="SELECTED">SELECTED</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="REVIEW_REQUIRED">REVIEW REQUIRED</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-gray-700">Reason</label>
                <textarea
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  rows={4}
                  placeholder="Explain the final decision based on the evaluation evidence."
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-violet-400"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <div className="text-sm text-gray-600">
                AI Recommendation: <span className="font-semibold">{report.recommendation || report.aiRecommendation || 'Pending'}</span>
              </div>
              <button
                type="button"
                onClick={handleFinalDecision}
                disabled={savingDecision || decision === 'PENDING'}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingDecision ? 'Saving...' : 'Save Final Decision'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateReportDetail;
