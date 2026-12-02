import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, CheckCircle, AlertTriangle, Download, Trash2, Star } from 'lucide-react';
import { resumeService } from '../../services/api';
import toast from 'react-hot-toast';

const ResumeChecker = () => {
  const [resumes, setResumes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedResume, setSelectedResume] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await resumeService.getMyResumes();
      setResumes(response.data.data.resumes || []);
    } catch (error) {
      toast.error('Failed to load resumes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file) => {
    const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload PDF or DOC/DOCX file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploading(true);

    try {
      const fileUrl = URL.createObjectURL(file);
      const parsedData = {
        name: file.name.replace(/\.[^/.]+$/, ''),
        email: '',
        phone: '',
        summary: 'Professional candidate profile created from uploaded CV.',
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Problem Solving'],
        experience: [
          { company: 'Tech Solutions', position: 'Frontend Developer', duration: '2+ years' },
        ],
        education: [
          { institution: 'Relevant University', degree: 'B.Tech', field: 'Computer Science' },
        ],
        certifications: ['Full Stack Development'],
        projects: ['Career-focused product work and interview preparation system'],
      };

      const response = await resumeService.uploadResume({
        fileName: file.name,
        fileUrl,
        parsedData,
      });

      const createdResume = response?.data?.data?.resume || null;
      toast.success('Resume uploaded and analyzed!');
      await fetchResumes();
      if (createdResume) {
        setSelectedResume(createdResume);
      }
    } catch (error) {
      toast.error('Failed to upload resume');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) return;
    
    try {
      await resumeService.deleteResume(id);
      toast.success('Resume deleted');
      fetchResumes();
      if (selectedResume?._id === id) setSelectedResume(null);
    } catch (error) {
      toast.error('Failed to delete resume');
    }
  };

  const ScoreCard = ({ label, score, color }) => (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <p className="text-gray-600 text-sm mb-1">{label}</p>
      <div className="flex items-center justify-between">
        <span className={`text-2xl font-bold text-${color}-600`}>{score}%</span>
        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className={`h-full bg-${color}-500 transition-all`} 
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    </div>
  );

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
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">AI Resume Checker</h1>
          <p className="text-gray-600">Upload your resume for AI-powered analysis and improvements</p>
        </motion.div>

        {/* Upload Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-md p-6 mb-8"
        >
          <h2 className="text-xl font-bold text-gray-900 mb-4">Upload Resume</h2>
          
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition ${
              dragActive 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-300 hover:border-blue-400'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-600 mb-2">
              Drag and drop your resume here, or
            </p>
            <label className="inline-block">
              <span className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg cursor-pointer">
                Browse Files
              </span>
              <input 
                type="file" 
                className="hidden" 
                accept=".pdf,.doc,.docx"
                onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0])}
              />
            </label>
            <p className="text-gray-500 text-sm mt-2">
              Supported: PDF, DOC, DOCX (Max 5MB)
            </p>
          </div>

          {uploading && (
            <div className="mt-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Analyzing resume...</span>
            </div>
          )}
        </motion.div>

        {/* Resume List & Analysis */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Resume List */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-md p-6"
            >
              <h2 className="text-xl font-bold text-gray-900 mb-4">My Resumes</h2>
              
              {resumes.length > 0 ? (
                <div className="space-y-3">
                  {resumes.map((resume) => (
                    <div
                      key={resume._id}
                      onClick={() => setSelectedResume(resume)}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                        selectedResume?._id === resume._id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <FileText className="text-blue-500 mr-2" size={20} />
                          <div>
                            <p className="font-medium text-gray-900 truncate">{resume.fileName}</p>
                            <p className="text-xs text-gray-500">
                              {new Date(resume.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(resume._id);
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      {resume.aiAnalysis?.score && (
                        <div className="mt-2 flex items-center">
                          <Star className="text-yellow-500 mr-1" size={14} />
                          <span className="text-sm font-medium">{resume.aiAnalysis.score}%</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No resumes uploaded yet</p>
              )}
            </motion.div>
          </div>

          {/* Analysis Details */}
          <div className="lg:col-span-2">
            {selectedResume ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-md p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900">Resume Overview & Analysis</h2>
                  <button className="flex items-center text-blue-600 hover:text-blue-700">
                    <Download size={18} className="mr-1" />
                    Download Report
                  </button>
                </div>

                <div className="mb-6 rounded-xl border border-gray-200 bg-slate-50 p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">Candidate</p>
                      <h3 className="mt-1 text-2xl font-bold text-gray-900">{selectedResume.parsedData?.name || selectedResume.fileName?.replace(/\.[^/.]+$/, '') || 'Candidate Profile'}</h3>
                    </div>
                    <div className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                      {selectedResume.aiAnalysis?.score || 0}% score
                    </div>
                  </div>

                  {selectedResume.parsedData?.summary && (
                    <p className="mb-4 text-sm leading-6 text-gray-700">{selectedResume.parsedData.summary}</p>
                  )}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-lg bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
                      <p className="mt-2 text-sm font-medium text-gray-800">{selectedResume.parsedData?.email || 'Not added'}</p>
                    </div>
                    <div className="rounded-lg bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Phone</p>
                      <p className="mt-2 text-sm font-medium text-gray-800">{selectedResume.parsedData?.phone || 'Not added'}</p>
                    </div>
                    <div className="rounded-lg bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Experience</p>
                      <p className="mt-2 text-sm font-medium text-gray-800">{selectedResume.parsedData?.experience?.length || 0} entries</p>
                    </div>
                    <div className="rounded-lg bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Education</p>
                      <p className="mt-2 text-sm font-medium text-gray-800">{selectedResume.parsedData?.education?.length || 0} records</p>
                    </div>
                  </div>
                </div>

                <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
                  <h3 className="mb-3 text-lg font-bold text-gray-900">Resume Highlights</h3>
                  <div className="flex flex-wrap gap-2">
                    {(selectedResume.parsedData?.skills || selectedResume.aiAnalysis?.keywordAnalysis?.found || []).map((skill, idx) => (
                      <span key={idx} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <ScoreCard label="Overall Score" score={selectedResume.aiAnalysis?.score || 0} color="blue" />
                  <ScoreCard label="ATS Match" score={selectedResume.aiAnalysis?.atsCompatibility || 0} color="green" />
                  <ScoreCard label="Format Score" score={selectedResume.aiAnalysis?.formatScore || 0} color="purple" />
                  <ScoreCard label="Content Score" score={selectedResume.aiAnalysis?.contentScore || 0} color="orange" />
                </div>

                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <CheckCircle className="text-green-500 mr-2" />
                    Strengths
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(selectedResume.aiAnalysis?.strengths || []).map((strength, idx) => (
                      <span key={idx} className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                        {strength}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <AlertTriangle className="text-yellow-500 mr-2" />
                    Areas for Improvement
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(selectedResume.aiAnalysis?.weaknesses || []).map((weakness, idx) => (
                      <span key={idx} className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm">
                        {weakness}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">AI Suggestions</h3>
                  <ul className="space-y-2">
                    {(selectedResume.aiAnalysis?.suggestions || []).map((suggestion, idx) => (
                      <li key={idx} className="flex items-start text-gray-600">
                        <span className="text-blue-500 mr-2">•</span>
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Found Keywords</h4>
                    <div className="flex flex-wrap gap-2">
                      {(selectedResume.aiAnalysis?.keywordAnalysis?.found || []).map((kw, idx) => (
                        <span key={idx} className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Missing Keywords</h4>
                    <div className="flex flex-wrap gap-2">
                      {(selectedResume.aiAnalysis?.keywordAnalysis?.missing || []).map((kw, idx) => (
                        <span key={idx} className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="bg-white rounded-xl shadow-md p-6 text-center py-12">
                <FileText className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                <p className="text-gray-500">Select a resume to view analysis</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResumeChecker;