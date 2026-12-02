import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  TimerReset,
  User,
  Users,
  ArrowRight,
  ClipboardList,
} from 'lucide-react';
import { interviewService } from '../services/api';
import toast from 'react-hot-toast';

const CreateInterview = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidates, setSelectedCandidates] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    company: '',
    position: '',
    scheduledDate: '',
    scheduledTime: '',
    duration: 60,
    accessType: 'approval-based',
    enableRecording: true,
    programmingLanguages: ['JavaScript'],
    difficulty: 'medium',
  });

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      const response = await interviewService.getAllCandidates();
      setCandidates(response.data?.data?.candidates || []);
    } catch (error) {
      console.error('Failed to fetch candidates:', error);
      toast.error('Unable to load candidate list');
    }
  };

  const toggleCandidate = (candidateId) => {
    setSelectedCandidates((current) =>
      current.includes(candidateId)
        ? current.filter((id) => id !== candidateId)
        : [...current, candidateId]
    );
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleLanguageToggle = (lang) => {
    setFormData({
      ...formData,
      programmingLanguages: formData.programmingLanguages.includes(lang)
        ? formData.programmingLanguages.filter((l) => l !== lang)
        : [...formData.programmingLanguages, lang],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedCandidates.length === 0) {
      toast.error('Select at least one candidate for this interview.');
      return;
    }
    setIsLoading(true);

    try {
      const scheduledDateTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);

      await interviewService.createInterview({
        title: formData.title,
        description: formData.description,
        company: formData.company,
        position: formData.position,
        scheduledDate: scheduledDateTime,
        duration: parseInt(formData.duration, 10),
        accessType: formData.accessType,
        enableRecording: formData.enableRecording,
        programmingLanguages: formData.programmingLanguages,
        difficulty: formData.difficulty,
        candidates: selectedCandidates,
      });

      toast.success('Interview created successfully!');
      navigate('/dashboard/interviewer');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create interview');
    } finally {
      setIsLoading(false);
    }
  };

  const languages = ['JavaScript', 'Python', 'Java', 'C++', 'Go', 'Rust'];
  const inputClass =
    'w-full rounded-xl border border-[#2d3b68] bg-[#0d1835] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-400 outline-none transition duration-200 focus:border-[#5bb9ff] focus:ring-2 focus:ring-[#5bb9ff]/25';
  const labelClass = 'mb-2 block text-[13px] font-semibold tracking-[0.02em] text-[#dfeaff]';

  return (
    <div className="min-h-screen bg-[#030b1d] px-4 py-6 text-white md:px-8">
      <div className="mx-auto max-w-[1420px] overflow-hidden rounded-[30px] border border-[#1a2648] bg-[#040d22] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
        <div className="flex min-h-0 flex-col lg:min-h-[900px] lg:flex-row">
          <aside className="relative w-full border-b border-[#1d2c4d] bg-[#060e27] p-5 lg:w-[250px] lg:border-b-0 lg:border-r">
            <div className="absolute inset-0 opacity-70">
              <div className="absolute left-[-40px] top-[-24px] h-[170px] w-[170px] rounded-full border border-[#6a4dfb]/70 bg-[radial-gradient(circle,_rgba(122,90,255,0.34),_transparent_68%)]" />
              <div className="absolute bottom-8 left-10 h-20 w-20 rounded-full border border-[#5be1d6]/60 bg-[radial-gradient(circle,_rgba(91,225,214,0.18),_transparent_70%)]" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
              <div className="mb-8 flex items-center justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#7c5bff] bg-[radial-gradient(circle,_rgba(124,91,255,0.25),_rgba(18,22,47,0.9)_70%)] shadow-[0_0_30px_rgba(124,91,255,0.4)]">
                  <CalendarDays className="h-8 w-8 text-[#b7d5ff]" />
                </div>
              </div>

              <nav className="relative space-y-4 pl-2">
                {[
                  { label: 'Interview Setup', active: true },
                  { label: 'Basic Information', active: false },
                  { label: 'Job Details', active: false },
                  { label: 'Schedule & Settings', active: false },
                  { label: 'Preferences', active: false },
                  { label: 'Access & Invite', active: false },
                ].map((item, index) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className="relative flex flex-col items-center">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border text-[10px] font-bold ${
                          item.active
                            ? 'border-[#7c5bff] bg-[#7c5bff] text-white shadow-[0_0_18px_rgba(124,91,255,0.5)]'
                            : 'border-[#3a4f7d] bg-[#0c1734] text-[#d4ddff]'
                        }`}
                      >
                        {index + 1}
                      </div>
                      {index < 5 && (
                        <div className="mt-1 h-8 w-px bg-gradient-to-b from-[#8b67ff] via-[#4c7cff] to-transparent" />
                      )}
                    </div>

                    <div
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 transition ${
                        item.active
                          ? 'bg-[#101d3a] text-white shadow-[inset_0_0_0_1px_rgba(124,91,255,0.25)]'
                          : 'text-[#b9c8eb]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {index === 0 && <FileText className="h-4 w-4" />}
                        {index === 1 && <Building2 className="h-4 w-4" />}
                        {index === 2 && <Briefcase className="h-4 w-4" />}
                        {index === 3 && <CalendarDays className="h-4 w-4" />}
                        {index === 4 && <Sparkles className="h-4 w-4" />}
                        {index === 5 && <Users className="h-4 w-4" />}
                        <span className="text-[12px] font-medium uppercase tracking-wide">{item.label}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </nav>

              <div className="relative mt-auto rounded-[22px] border border-[#2a3d6a] bg-[#091327] p-4 text-center shadow-[0_15px_35px_rgba(32,28,84,0.3)]">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f6f1ff] text-[#7c5bff] shadow-[0_0_20px_rgba(124,91,255,0.5)]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-[#b7c9ee]">“Great interviews start with great preparation.”</p>
              </div>
            </div>
          </aside>

          <main className="flex-1 bg-[#050d22] p-5 md:p-8 xl:p-10">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <h1 className="text-4xl font-black tracking-tight text-white md:text-5xl">
                  Create <span className="text-[#8e7cf6]">Interview</span>
                </h1>
                <p className="mt-2 text-lg text-[#9bb0d5]">Design your interview experience</p>
              </div>

              <div className="relative flex h-20 w-20 items-center justify-center rounded-[22px] border border-[#6e57ff] bg-[linear-gradient(135deg,_rgba(132,116,255,0.22),_rgba(16,24,46,0.7))] shadow-[0_16px_30px_rgba(118,92,255,0.45)]">
                <div className="absolute -left-4 top-1 h-6 w-6 rounded-full border border-[#ffdb8d] bg-[#f3c76c]/80" />
                <div className="absolute right-4 top-3 h-5 w-5 rounded-full border border-[#9dffea] bg-[#7fe0d2]/80" />
                <ClipboardList className="h-9 w-9 text-[#eef3ff]" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <section className="rounded-[24px] border border-[#1e2d52] bg-[#0a1331] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
                <div className="grid gap-5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Interview Title <span className="text-[#8b9eff]">*</span>
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                      <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="e.g., Senior Backend Engineer"
                        required
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Company <span className="text-[#8b9eff]">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                      <input
                        type="text"
                        name="company"
                        value={formData.company}
                        onChange={handleChange}
                        placeholder="e.g., TechCorp"
                        required
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <label className={labelClass}>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    maxLength={500}
                    rows="4"
                    placeholder="Interview description and requirements"
                    className={`${inputClass} resize-none`}
                  />
                  <div className="mt-2 text-right text-xs text-[#95abcf]">
                    {formData.description.length} / 500
                  </div>
                </div>
              </section>

              <section className="rounded-[24px] border border-[#1e2d52] bg-[#0a1331] p-5">
                <div className="grid gap-5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Position <span className="text-[#8b9eff]">*</span>
                    </label>
                    <div className="relative">
                      <Briefcase className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                      <input
                        type="text"
                        name="position"
                        value={formData.position}
                        onChange={handleChange}
                        placeholder="e.g., Backend Engineer"
                        required
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Date <span className="text-[#8b9eff]">*</span>
                    </label>
                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                      <input
                        type="date"
                        name="scheduledDate"
                        value={formData.scheduledDate}
                        onChange={handleChange}
                        required
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Time <span className="text-[#8b9eff]">*</span>
                    </label>
                    <div className="relative">
                      <Clock3 className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                      <input
                        type="time"
                        name="scheduledTime"
                        value={formData.scheduledTime}
                        onChange={handleChange}
                        required
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>Duration (minutes)</label>
                    <div className="relative">
                      <TimerReset className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                      <input
                        type="number"
                        name="duration"
                        value={formData.duration}
                        onChange={handleChange}
                        min="15"
                        max="480"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Difficulty Level</label>
                    <div className="relative">
                      <select
                        name="difficulty"
                        value={formData.difficulty}
                        onChange={handleChange}
                        className={`${inputClass} appearance-none pr-10`}
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-[24px] border border-[#1e2d52] bg-[#0a1331] p-5">
                <label className={labelClass}>Supported Languages</label>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {languages.map((lang) => {
                    const selected = formData.programmingLanguages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => handleLanguageToggle(lang)}
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                          selected
                            ? 'border-[#7c5bff] bg-[#7c5bff]/15 text-white shadow-[0_0_0_1px_rgba(124,91,255,0.25)]'
                            : 'border-[#2d3b68] bg-[#0d1835] text-[#dfeaff] hover:border-[#4c6bc5]'
                        }`}
                      >
                        <span>{lang}</span>
                        {selected && <Check className="h-4 w-4 text-[#b8c9ff]" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 grid gap-5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>Access Type</label>
                    <div className="relative">
                      <select
                        name="accessType"
                        value={formData.accessType}
                        onChange={handleChange}
                        className={`${inputClass} appearance-none pr-10`}
                      >
                        <option value="approval-based">Approval Based</option>
                        <option value="direct">Direct Access</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[#8ba9d8]" />
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-3 rounded-xl border border-[#2d3b68] bg-[#0f1b38] px-4 py-3">
                    <div>
                      <div className={labelClass}>Enable Recording</div>
                      <div className="text-xs text-[#9cb1d5]">Interview sessions will be recorded</div>
                    </div>

                    <button
                      type="button"
                      aria-label="Toggle recording"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          enableRecording: !prev.enableRecording,
                        }))
                      }
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                        formData.enableRecording ? 'bg-[#8e7cf6]' : 'bg-[#2d395e]'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-white transition ${
                          formData.enableRecording ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </section>

              <section className="rounded-[24px] border border-[#1e2d52] bg-[#0a1331] p-5">
                <div className="mb-3 flex items-center gap-2 text-[#dfeaff]">
                  <Mail className="h-4 w-4 text-[#7ec8ff]" />
                  <span className={labelClass}>Select Candidate(s)</span>
                </div>

                {candidates.length > 0 ? (
                  <div className="space-y-3">
                    <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-[#2d3b68] bg-[#0d1835] p-3">
                      {candidates.map((candidate) => {
                        const isSelected = selectedCandidates.includes(candidate._id);
                        return (
                          <button
                            key={candidate._id}
                            type="button"
                            onClick={() => toggleCandidate(candidate._id)}
                            className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                              isSelected
                                ? 'border-[#7c5bff] bg-[#7c5bff]/15 text-white'
                                : 'border-[#2d3b68] bg-[#0a1331] text-[#dfeaff] hover:border-[#4c6bc5]'
                            }`}
                          >
                            <div>
                              <div className="font-medium">
                                {candidate.firstName} {candidate.lastName}
                              </div>
                              <div className="text-xs text-[#91a8d6]">{candidate.email}</div>
                            </div>
                            {isSelected && <Check className="h-4 w-4 text-[#b8c9ff]" />}
                          </button>
                        );
                      })}
                    </div>

                    {selectedCandidates.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedCandidates.map((candidateId) => {
                          const selectedCandidate = candidates.find((candidate) => candidate._id === candidateId);
                          return (
                            <span
                              key={candidateId}
                              className="rounded-full border border-[#7c5bff] bg-[#7c5bff]/15 px-3 py-1 text-xs text-[#dfeaff]"
                            >
                              {selectedCandidate ? `${selectedCandidate.firstName} ${selectedCandidate.lastName}` : 'Selected'}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#2d3b68] bg-[#0d1835] p-4 text-sm text-[#8da7cc]">
                    No candidates found yet.
                  </div>
                )}
              </section>

              <div className="flex flex-col-reverse gap-4 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className="rounded-xl border border-[#2d3b68] bg-[#0b142e] px-6 py-3 text-sm font-semibold text-[#e7eeff] transition hover:border-[#4a5f9d]"
                  onClick={() => navigate('/dashboard/interviewer')}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5d8cff] via-[#7b64ff] to-[#8d5af6] px-6 py-3 text-sm font-bold text-white shadow-[0_16px_30px_rgba(110,93,255,0.4)] transition hover:brightness-110 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{isLoading ? 'Creating...' : 'Create Interview'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </main>
        </div>
      </div>
    </div>
  );
};

export default CreateInterview;
