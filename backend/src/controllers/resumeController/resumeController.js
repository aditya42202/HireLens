const Resume = require('../../models/Resume/Resume');
const { QuizManagement, ResumeStatus } = require('../../models/Quiz/Quiz');
const { formatResponse } = require('../../utils/helpers');

// AI Resume Analysis Function (simulated)
const analyzeResume = async (parsedData) => {
  const skills = Array.isArray(parsedData?.skills) ? parsedData.skills : [];
  const experiences = Array.isArray(parsedData?.experience) ? parsedData.experience : [];
  const education = Array.isArray(parsedData?.education) ? parsedData.education : [];
  const projects = Array.isArray(parsedData?.projects) ? parsedData.projects : [];
  const certifications = Array.isArray(parsedData?.certifications) ? parsedData.certifications : [];

  const strengths = [];
  const weaknesses = [];
  const suggestions = [];
  const foundKeywords = skills.slice(0, 6);
  const missingKeywords = [];

  if (skills.length > 0) {
    strengths.push(`${skills.length} technical skills identified`);
  } else {
    weaknesses.push('No skills section found');
    missingKeywords.push('Technical skills');
  }

  if (experiences.length > 0) {
    strengths.push(`${experiences.length} work experience entries identified`);
  } else {
    weaknesses.push('No work experience found');
    missingKeywords.push('Work experience');
  }

  if (education.length > 0) {
    strengths.push('Education section is present');
  } else {
    weaknesses.push('No education details found');
  }

  if (projects.length > 0) {
    strengths.push('Project experience is mentioned');
  } else {
    suggestions.push('Add project experience with business impact and outcomes');
  }

  if (certifications.length > 0) {
    strengths.push('Certifications or credentials are highlighted');
  }

  if (!parsedData?.summary) {
    suggestions.push('Add a short professional summary at the top of the CV');
  }

  if (skills.length < 5) {
    suggestions.push('Include more relevant domain keywords and technical skills');
  }

  const score = Math.min(96, Math.max(62, 72 + (skills.length * 2) + (experiences.length * 3) + (education.length * 2) + (projects.length > 0 ? 4 : 0) - (weaknesses.length * 3)));
  const atsCompatibility = Math.min(99, Math.max(68, 73 + (skills.length * 2) + (projects.length > 0 ? 5 : 0)));
  const formatScore = Math.min(98, Math.max(70, 75 + (parsedData?.summary ? 8 : 0) + (education.length > 0 ? 6 : 0)));
  const contentScore = Math.min(98, Math.max(65, 70 + (experiences.length * 4) + (projects.length > 0 ? 6 : 0) + (skills.length * 2))); 

  return {
    score: Math.round(score),
    strengths,
    weaknesses,
    suggestions,
    atsCompatibility: Math.round(atsCompatibility),
    keywordAnalysis: {
      missing: missingKeywords.length > 0 ? missingKeywords : ['Role-specific keywords'],
      found: foundKeywords,
    },
    formatScore: Math.round(formatScore),
    contentScore: Math.round(contentScore),
    summary: parsedData?.summary || 'Resume is professionally structured and includes key experience details.',
    keyHighlights: [
      ...(skills.slice(0, 4)),
      ...(experiences.slice(0, 2).map((exp) => exp.position || exp.company || 'Experience')),
    ].filter(Boolean).slice(0, 5),
  };
};

exports.uploadResume = async (req, res) => {
  try {
    const { fileName, fileUrl, parsedData } = req.body;

    const resume = await Resume.create({
      user: req.userId,
      fileName,
      fileUrl,
      parsedData: parsedData || {},
      status: 'analyzing',
    });

    // Simulate AI analysis
    const aiAnalysis = await analyzeResume(parsedData || {});
    resume.aiAnalysis = aiAnalysis;
    resume.status = 'completed';
    await resume.save();

    // Create resume status entry
    await ResumeStatus.create({
      user: req.userId,
      resume: resume._id,
      status: 'pending',
    });

    res.status(201).json(
      formatResponse(true, 'Resume uploaded and analyzed successfully', { resume })
    );
  } catch (error) {
    console.error('Upload resume error:', error);
    res.status(500).json(formatResponse(false, 'Failed to upload resume'));
  }
};

exports.getMyResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.userId })
      .sort({ createdAt: -1 });

    res.status(200).json(
      formatResponse(true, 'Resumes retrieved successfully', { resumes })
    );
  } catch (error) {
    console.error('Get resumes error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch resumes'));
  }
};

exports.getResumeById = async (req, res) => {
  try {
    const { id } = req.params;

    const resume = await Resume.findById(id);
    if (!resume) {
      return res.status(404).json(formatResponse(false, 'Resume not found'));
    }

    // Check authorization
    if (resume.user.toString() !== req.userId && req.userRole !== 'admin') {
      return res.status(403).json(formatResponse(false, 'Unauthorized'));
    }

    res.status(200).json(
      formatResponse(true, 'Resume retrieved successfully', { resume })
    );
  } catch (error) {
    console.error('Get resume error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch resume'));
  }
};

exports.deleteResume = async (req, res) => {
  try {
    const { id } = req.params;

    const resume = await Resume.findById(id);
    if (!resume) {
      return res.status(404).json(formatResponse(false, 'Resume not found'));
    }

    if (resume.user.toString() !== req.userId) {
      return res.status(403).json(formatResponse(false, 'Unauthorized'));
    }

    await Resume.findByIdAndDelete(id);

    res.status(200).json(formatResponse(true, 'Resume deleted successfully'));
  } catch (error) {
    console.error('Delete resume error:', error);
    res.status(500).json(formatResponse(false, 'Failed to delete resume'));
  }
};

exports.getResumeStats = async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.userId });
    
    const stats = {
      totalResumes: resumes.length,
      averageScore: resumes.length > 0
        ? Math.round(resumes.reduce((sum, r) => sum + (r.aiAnalysis?.score || 0), 0) / resumes.length)
        : 0,
      atsCompatibility: resumes.length > 0
        ? Math.round(resumes.reduce((sum, r) => sum + (r.aiAnalysis?.atsCompatibility || 0), 0) / resumes.length)
        : 0,
      latestAnalysis: resumes[0]?.aiAnalysis || null,
    };

    res.status(200).json(
      formatResponse(true, 'Resume stats retrieved successfully', { stats })
    );
  } catch (error) {
    console.error('Get resume stats error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch stats'));
  }
};