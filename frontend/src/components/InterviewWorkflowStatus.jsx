import React from 'react';

const statusStyles = {
  draft: 'bg-slate-100 text-slate-700',
  scheduled: 'bg-amber-100 text-amber-800',
  'waiting-room': 'bg-blue-100 text-blue-800',
  precheck: 'bg-violet-100 text-violet-800',
  'in-progress': 'bg-emerald-100 text-emerald-800',
  paused: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-emerald-700 text-white',
  terminated: 'bg-red-600 text-white',
  cancelled: 'bg-slate-300 text-slate-800',
};

const formatState = (state = 'draft') => state.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

const InterviewWorkflowStatus = ({ interview, session, remainingSeconds = 0 }) => {
  const state = interview?.currentState || interview?.status || 'draft';
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Workflow state</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">{formatState(state)}</h3>
        </div>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[state] || statusStyles.draft}`}>
          {state}
        </span>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Session</p>
          <p className="mt-1 font-medium text-slate-800">{session?.status || 'created'}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Time remaining</p>
          <p className="mt-1 font-medium text-slate-800">
            {minutes}:{String(seconds).padStart(2, '0')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default InterviewWorkflowStatus;
