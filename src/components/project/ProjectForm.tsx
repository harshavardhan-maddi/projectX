import React, { useState } from 'react';
import { X, Github, Globe } from 'lucide-react';
import type { ProjectCategory, ProjectInput, UserSummary } from '../../types';
import { TeamPicker } from './TeamPicker';
import { githubRepoUrl } from '../../types/links';

const inputCls =
  'w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 placeholder-soil-400 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400';
const labelCls = 'block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1';

const isWebUrl = (v: string) => /^https?:\/\/\S+$/i.test(v);

/** Type a value and press Enter or comma to add it; × removes it. */
const TagInput: React.FC<{
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
}> = ({ id, values, onChange, placeholder }) => {
  const [draft, setDraft] = useState('');

  const add = (raw: string) => {
    const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
    const next = [...values];
    for (const p of parts) if (!next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next.slice(0, 50));
    setDraft('');
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 bg-[#FAFAFA] border border-soil-200 rounded-lg p-1.5 focus-within:ring-2 focus-within:ring-sky-300 focus-within:border-sky-400">
      {values.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-md bg-white border border-soil-200 text-xs font-mono text-soil-900">
          {v}
          <button
            type="button"
            onClick={() => onChange(values.filter((x) => x !== v))}
            className="p-0.5 rounded text-soil-400 hover:text-red-600"
            aria-label={`Remove ${v}`}
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (draft.trim()) add(draft);
          } else if (e.key === 'Backspace' && !draft && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
        onBlur={() => draft.trim() && add(draft)}
        placeholder={values.length ? 'Add more…' : placeholder}
        className="flex-1 min-w-[8rem] bg-transparent text-sm p-1 text-soil-900 placeholder-soil-400 focus:outline-none"
      />
    </div>
  );
};

interface ProjectFormProps {
  initial: ProjectInput;
  categories: ProjectCategory[];
  /** The main button (e.g. Publish / Save Changes) */
  submitLabel: string;
  onSubmit: (values: ProjectInput) => Promise<void>;
  /** An optional second button (e.g. Save Draft), also validated */
  secondary?: { label: string; onClick: (values: ProjectInput) => Promise<void> };
  cancel?: React.ReactNode;
}

/**
 * The innovation form: title, category, description, problem statement,
 * solution, GitHub URL, deployed URL, tools and technologies, published by one
 * innovator or a team.
 */
export const ProjectForm: React.FC<ProjectFormProps> = ({ initial, categories, submitLabel, onSubmit, secondary, cancel }) => {
  const [v, setV] = useState<ProjectInput>(initial);
  const [isTeam, setIsTeam] = useState(!!initial.isTeamProject);
  const [slots, setSlots] = useState<(UserSummary | null)[]>(initial.teamMembers?.length ? initial.teamMembers : [null]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) => setV((prev) => ({ ...prev, [key]: value }));

  const run = async (action: (values: ProjectInput) => Promise<void>) => {
    const values: ProjectInput = {
      ...v,
      title: v.title.trim(),
      description: v.description.trim(),
      problemStatement: v.problemStatement.trim(),
      proposedSolution: v.proposedSolution.trim(),
      githubUrl: v.githubUrl?.trim() || undefined,
      liveUrl: v.liveUrl?.trim() || undefined,
      isTeamProject: isTeam,
      teamMembers: isTeam ? slots.filter((m): m is UserSummary => !!m) : [],
    };
    if (isTeam && slots.some((m) => !m)) {
      return setError(`Please add all ${slots.length} team mate${slots.length > 1 ? 's' : ''}, or choose fewer.`);
    }
    if (!values.title || !values.category || !values.description || !values.problemStatement || !values.proposedSolution) {
      return setError('Please fill in the title, category, description, problem statement, solution and GitHub URL.');
    }
    const github = githubRepoUrl(values.githubUrl ?? '');
    if (!github) return setError('Please add the GitHub URL of your innovation, like https://github.com/you/project.');
    values.githubUrl = github;
    if (values.liveUrl && !isWebUrl(values.liveUrl)) return setError('Deployed URL must start with http:// or https://');

    setError(null);
    setBusy(true);
    try {
      await action(values);
    } catch (err: any) {
      setError(err?.message || 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(onSubmit);
      }}
      className="bg-white border border-soil-200 rounded-2xl p-5 sm:p-8 space-y-5 shadow-subtle"
      noValidate
    >
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      <TeamPicker
        isTeam={isTeam}
        members={slots}
        onChange={(team, members) => {
          setIsTeam(team);
          setSlots(members);
        }}
      />

      <div>
        <label htmlFor="pf-title" className={labelCls}>
          Title <span className="text-red-500">*</span>
        </label>
        <input
          id="pf-title"
          maxLength={255}
          value={v.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Smart irrigation controller"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="pf-category" className={labelCls}>
          Category <span className="text-red-500">*</span>
        </label>
        <select id="pf-category" value={v.category} onChange={(e) => set('category', e.target.value)} className={`${inputCls} font-medium`}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="pf-description" className={labelCls}>
          Description <span className="text-red-500">*</span>
        </label>
        <textarea
          id="pf-description"
          rows={3}
          value={v.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="What is this innovation, in a few sentences?"
          className={`${inputCls} resize-y leading-relaxed`}
        />
      </div>

      <div>
        <label htmlFor="pf-problem" className={labelCls}>
          Problem Statement <span className="text-red-500">*</span>
        </label>
        <textarea
          id="pf-problem"
          rows={3}
          value={v.problemStatement}
          onChange={(e) => set('problemStatement', e.target.value)}
          placeholder="What problem does it solve, and for whom?"
          className={`${inputCls} resize-y leading-relaxed`}
        />
      </div>

      <div>
        <label htmlFor="pf-solution" className={labelCls}>
          Solution <span className="text-red-500">*</span>
        </label>
        <textarea
          id="pf-solution"
          rows={4}
          value={v.proposedSolution}
          onChange={(e) => set('proposedSolution', e.target.value)}
          placeholder="How does your innovation solve it?"
          className={`${inputCls} resize-y leading-relaxed`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pf-github" className={labelCls}>
            GitHub URL <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Github className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="pf-github"
              type="url"
              inputMode="url"
              value={v.githubUrl ?? ''}
              onChange={(e) => set('githubUrl', e.target.value)}
              placeholder="https://github.com/you/project"
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>
        <div>
          <label htmlFor="pf-live" className={labelCls}>
            Deployed URL
          </label>
          <div className="relative">
            <Globe className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="pf-live"
              type="url"
              inputMode="url"
              value={v.liveUrl ?? ''}
              onChange={(e) => set('liveUrl', e.target.value)}
              placeholder="https://…"
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="pf-tools" className={labelCls}>
          Used Tools
        </label>
        <TagInput
          id="pf-tools"
          values={v.tools}
          onChange={(tools) => set('tools', tools)}
          placeholder="e.g. VS Code, Figma, Arduino IDE (press Enter after each)"
        />
      </div>

      <div>
        <label htmlFor="pf-tech" className={labelCls}>
          Technologies
        </label>
        <TagInput
          id="pf-tech"
          values={v.technologies}
          onChange={(technologies) => set('technologies', technologies)}
          placeholder="e.g. React, Python, ESP32 (press Enter after each)"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-soil-100">
        {cancel}
        {secondary && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(secondary.onClick)}
            className="px-4 py-2.5 rounded-lg border border-soil-300 text-sm font-semibold text-soil-700 hover:bg-soil-50 disabled:opacity-60"
          >
            {secondary.label}
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="px-6 py-2.5 rounded-lg bg-sky-600 text-cream-100 text-sm font-bold hover:bg-sky-700 shadow-sm disabled:opacity-60"
        >
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
};
