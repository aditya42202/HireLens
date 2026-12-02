import React from 'react';
import {
  Bell,
  BellRing,
  BrainCircuit,
  Check,
  CheckCircle2,
  FileText,
  Gavel,
  LayoutDashboard,
  ShieldCheck,
  User,
  Video,
} from 'lucide-react';

export const interviewLifecycleStages = [
  { icon: User, title: 'Recruiter creates interview', description: 'Interview plan created and candidates assigned.' },
  { icon: Bell, title: 'Candidate notification', description: 'Candidate receives the invitation and gets notified.' },
  { icon: LayoutDashboard, title: 'Candidate dashboard', description: 'Candidate reviews upcoming interview requests.' },
  { icon: Check, title: 'Accept / decline', description: 'Candidate confirms or rejects the invitation.' },
  { icon: Video, title: 'Live recruiter-candidate interview', description: 'The actual recruiter-candidate session begins.' },
  { icon: FileText, title: 'Recruiter evaluation', description: 'Recruiter reviews technical and soft-skill performance.' },
  { icon: CheckCircle2, title: 'Interview completion', description: 'Session ends and interview is marked complete.' },
  { icon: BrainCircuit, title: 'AI report generation', description: 'AI compiles findings into a structured report.' },
  { icon: ShieldCheck, title: 'AI recommendation', description: 'AI weighs interview evidence against the role requirements and recommends SELECT, REVIEW_REQUIRED, or REJECT.' },
  { icon: Gavel, title: 'Recruiter final decision', description: 'Recruiter validates the recommendation and decides.' },
  { icon: BellRing, title: 'Candidate result notification', description: 'Candidate receives the final outcome.' },
];

const InterviewLifecycleTimeline = ({ currentStage = 4, title = 'Interview lifecycle', onStageChange }) => {
  const [selectedStage, setSelectedStage] = React.useState(currentStage);

  React.useEffect(() => {
    setSelectedStage(currentStage);
  }, [currentStage]);

  const handleStageClick = (index) => {
    setSelectedStage(index);
    if (onStageChange) onStageChange(index);
  };

  return (
    <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">Workflow</p>
          <h2 className="mt-2 text-2xl font-bold text-gray-900">{title}</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-700">
            Stage {Math.min(selectedStage + 1, interviewLifecycleStages.length)}/11
          </span>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-sm text-violet-700">
        Active step: <span className="font-semibold">{interviewLifecycleStages[selectedStage]?.title}</span>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {interviewLifecycleStages.map((stage, index) => {
          const Icon = stage.icon;
          const isDone = index < selectedStage;
          const isCurrent = index === selectedStage;

          return (
            <button
              type="button"
              key={stage.title}
              onClick={() => handleStageClick(index)}
              className={`w-full rounded-xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                isCurrent
                  ? 'border-violet-300 bg-violet-50 shadow-sm'
                  : isDone
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    isCurrent
                      ? 'bg-violet-600 text-white'
                      : isDone
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isDone ? <CheckCircle2 size={18} /> : <Icon size={16} />}
                </span>
                <span className="text-xs font-semibold text-slate-500">0{index + 1}</span>
              </div>

              <h3 className="text-base font-semibold text-gray-900">{stage.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{stage.description}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default InterviewLifecycleTimeline;
