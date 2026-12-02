import React, { useCallback, useEffect, useState } from 'react';
import { User, Briefcase, Mail, Phone, Globe, Linkedin, Github, Pencil, X } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

const ProfilePage = () => {
  const { user, updateProfile } = useAuthStore();
  const role = user?.role || 'candidate';
  const isCandidate = role === 'candidate';

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    designation: '',
    skills: '',
    bio: '',
    github: '',
    linkedin: '',
    portfolio: '',
  });

  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const syncFormFromUser = useCallback(() => {
    if (!user) return;

    setForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      phone: user.phone || '',
      company: user.company || '',
      designation: user.designation || '',
      skills: Array.isArray(user.skills) ? user.skills.join(', ') : '',
      bio: user.bio || '',
      github: user.github || '',
      linkedin: user.linkedin || '',
      portfolio: user.portfolio || '',
    });
  }, [user]);

  useEffect(() => {
    syncFormFromUser();
  }, [syncFormFromUser]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        ...form,
        skills: form.skills
          .split(',')
          .map((skill) => skill.trim())
          .filter(Boolean),
        github: form.github?.trim() || null,
        linkedin: form.linkedin?.trim() || null,
        portfolio: form.portfolio?.trim() || null,
      };

      const result = await updateProfile(payload);
      if (result.success) {
        toast.success('Profile updated successfully');
        setIsEditing(false);
      } else {
        toast.error(result.error || 'Failed to update profile');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong while updating your profile');
    } finally {
      setSaving(false);
    }
  };

  const fullName = [form.firstName, form.lastName].filter(Boolean).join(' ') || 'Arun Kumar';
  const initials = (form.firstName?.charAt(0) || 'A') + (form.lastName?.charAt(0) || 'K');

  const readOnlyField = (label, value, icon, link, accentClass = 'from-violet-500 to-indigo-500') => {
    const hasValue = value && String(value).trim();
    const displayValue = hasValue ? value : 'Not added yet';

    return (
      <div className="group relative overflow-hidden rounded-[24px] border border-[#2a3d5d] bg-[#101d34] p-4 shadow-[0_0_0_1px_rgba(147,197,253,0.08)] transition-transform duration-200 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(168,85,247,0.12),transparent_45%)]" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br ${accentClass} text-white shadow-lg`}>
              {icon}
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/90">{label}</div>
              {link && hasValue ? (
                <a href={value} target="_blank" rel="noreferrer" className="mt-1 block text-sm font-medium text-white break-all hover:text-violet-200">
                  {displayValue}
                </a>
              ) : (
                <p className="mt-1 text-sm font-medium text-white/90 break-words">{displayValue}</p>
              )}
            </div>
          </div>
          <div className="text-violet-200/75">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </div>
        </div>
      </div>
    );
  };

  const cardFields = [
    { label: 'Email', value: form.email, icon: <Mail size={18} />, accentClass: 'from-violet-500 to-purple-500', link: false },
    { label: 'Phone', value: form.phone, icon: <Phone size={18} />, accentClass: 'from-sky-500 to-blue-500', link: false },
    { label: 'Company', value: form.company, icon: <Briefcase size={18} />, accentClass: 'from-emerald-500 to-teal-500', link: false },
    { label: isCandidate ? 'Skills' : 'Designation', value: isCandidate ? form.skills : form.designation, icon: isCandidate ? <User size={18} /> : <Briefcase size={18} />, accentClass: isCandidate ? 'from-amber-500 to-orange-500' : 'from-indigo-400 to-violet-500', link: false },
    { label: 'GitHub', value: form.github, icon: <Github size={18} />, accentClass: 'from-pink-500 to-rose-500', link: true },
    { label: 'LinkedIn', value: form.linkedin, icon: <Linkedin size={18} />, accentClass: 'from-sky-500 to-blue-600', link: true },
    { label: 'Portfolio', value: form.portfolio, icon: <Globe size={18} />, accentClass: 'from-violet-500 to-indigo-500', link: true },
  ].filter((field) => {
    if (!isCandidate && field.label === 'GitHub') return false;
    if (!isCandidate && field.label === 'Skills') return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#020b1d] px-3 py-6 text-white sm:px-5 md:px-8">
      <div className="mx-auto max-w-[1200px] rounded-[28px] border border-violet-500/20 bg-[#070f22] p-3 shadow-[0_0_30px_rgba(99,102,241,0.15)] md:p-4">
        <div className="relative overflow-hidden rounded-[28px] border border-violet-500/20 bg-[#070f22] p-3 md:p-5">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_20%,rgba(168,85,247,0.3),transparent_18%),radial-gradient(circle_at_70%_18%,rgba(236,72,153,0.28),transparent_18%),radial-gradient(circle_at_90%_90%,rgba(59,130,246,0.25),transparent_25%)]" />

          <div className="relative z-10 flex items-start gap-4 md:gap-6">
            <div className="hidden md:flex w-[92px] flex-col items-center gap-5 rounded-[20px] bg-gradient-to-b from-violet-500/30 to-indigo-500/10 px-3 py-5 ring-1 ring-violet-400/25">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-violet-100 shadow-inner shadow-violet-500/20"><User size={22} /></div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-violet-100 shadow-inner shadow-violet-500/20"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h18" /><path d="M3 6h18" /><path d="M3 18h18" /></svg></div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-violet-100 shadow-inner shadow-violet-500/20"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" /><path d="M4 9h16" /></svg></div>
            </div>

            <div className="relative flex-1 overflow-hidden rounded-[30px] border border-violet-500/40 bg-[radial-gradient(circle_at_top_left,rgba(147,51,234,0.25),transparent_30%),linear-gradient(90deg,#0a1533_0%,#1a123b_45%,#2d1345_100%)] px-4 py-6 md:px-7 md:py-8">
              <div className="absolute -right-10 top-0 h-52 w-52 rounded-full bg-pink-400/30 blur-3xl" />
              <div className="absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-violet-500/25 blur-3xl" />
              <div className="absolute bottom-0 left-1/2 h-20 w-[130%] -translate-x-1/2 rounded-t-[120%] border-t border-violet-400/40 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.3),rgba(30,41,59,0.1)_40%,transparent_70%)]" />

              <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-[28px] border-[3px] border-violet-300/60 bg-[#0a1230]/80 shadow-[0_0_30px_rgba(168,85,247,0.45)]">
                    <div className="absolute inset-2 rounded-[22px] border border-violet-300/50" />
                    <span className="relative text-4xl font-black text-white">{initials}</span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-3xl font-black tracking-tight text-white md:text-5xl">{fullName}</h2>
                    <p className="mt-2 text-xs font-semibold uppercase tracking-[0.35em] text-violet-200/80 md:text-sm">
                      {form.designation || (isCandidate ? 'Add your designation' : 'Add your title')}
                    </p>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-2 self-start rounded-full border border-violet-300/40 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-100 transition hover:bg-violet-500/20"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>
                )}
              </div>

              <div className="relative mt-8 h-20 opacity-80">
                <div className="absolute left-0 right-0 bottom-0 h-14 rounded-[40%] border-t border-violet-400/50 bg-[radial-gradient(circle_at_50%_0%,rgba(196,181,253,0.35),transparent_30%),linear-gradient(180deg,rgba(192,132,252,0.12),rgba(15,23,42,0))]" />
                <div className="absolute left-0 right-0 bottom-5 h-10 bg-[radial-gradient(circle_at_15%_20%,rgba(168,85,247,0.18),transparent_25%),radial-gradient(circle_at_50%_30%,rgba(59,130,246,0.18),transparent_25%),radial-gradient(circle_at_70%_10%,rgba(236,72,153,0.18),transparent_25%)]" />
              </div>
            </div>
          </div>
        </div>

        {isEditing ? (
          <div className="mt-6 rounded-[30px] border border-violet-500/20 bg-[#0d1a2f] p-5 md:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold text-white">Edit {isCandidate ? 'Candidate Profile' : 'Interviewer Profile'}</h3>
                <p className="text-sm text-slate-300">Update your details below.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  syncFormFromUser();
                  setIsEditing(false);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-slate-500/60 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
              >
                <X size={16} />
                Cancel
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">First Name</label>
                <input type="text" name="firstName" value={form.firstName} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none ring-0 placeholder:text-slate-500 focus:border-violet-400" />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Last Name</label>
                <input type="text" name="lastName" value={form.lastName} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none ring-0 placeholder:text-slate-500 focus:border-violet-400" />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} disabled className="w-full rounded-xl border border-slate-600 bg-slate-900/70 px-3 py-2.5 text-slate-400 outline-none cursor-not-allowed" />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Phone</label>
                <input type="tel" name="phone" value={form.phone} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="+91 98765 43210" />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Company</label>
                <input type="text" name="company" value={form.company} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="Your company" />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Designation</label>
                <input type="text" name="designation" value={form.designation} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder={isCandidate ? 'Frontend Developer' : 'Senior Interviewer'} />
              </div>

              {isCandidate && (
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Skills</label>
                  <input type="text" name="skills" value={form.skills} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="React, Node.js, MongoDB" />
                </div>
              )}

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Bio</label>
                <textarea name="bio" value={form.bio} onChange={handleChange} rows="4" className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="Write a short bio about yourself" />
              </div>

              {isCandidate && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">GitHub</label>
                  <input type="url" name="github" value={form.github} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="https://github.com/username" />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">LinkedIn</label>
                <input type="url" name="linkedin" value={form.linkedin} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="https://linkedin.com/in/username" />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Portfolio</label>
                <input type="url" name="portfolio" value={form.portfolio} onChange={handleChange} className="w-full rounded-xl border border-slate-600 bg-slate-950/40 px-3 py-2.5 text-white outline-none placeholder:text-slate-500 focus:border-violet-400" placeholder="https://yourportfolio.com" />
              </div>

              <div className="md:col-span-2 mt-2 flex justify-end gap-3">
                <button type="button" onClick={() => { syncFormFromUser(); setIsEditing(false); }} className="rounded-full border border-slate-500/70 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:brightness-110 disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="mt-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {cardFields.map((field) => readOnlyField(field.label, field.value, field.icon, field.link, field.accentClass))}
            </div>

            <div className="mt-4 rounded-[26px] border border-violet-500/20 bg-[#101d34] p-5 shadow-[0_0_0_1px_rgba(147,197,253,0.08)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-violet-500">
                    <User size={20} />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/90">Bio</div>
                  </div>
                </div>
                <div className="h-12 w-12 rounded-full border border-violet-400/40 bg-gradient-to-br from-violet-500/10 to-pink-500/10" />
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-200/90">{form.bio || 'Bio not added yet.'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
