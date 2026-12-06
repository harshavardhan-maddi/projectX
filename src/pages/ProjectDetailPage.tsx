import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Flag,
  Github,
  Globe,
  Lock,
  Pencil,
  Send,
  Star,
  Trash2,
  Users,
  Video,
  FileText,
} from 'lucide-react';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { LegoStateIllustration } from '../components/lego/LegoStateIllustration';
import { useAuth } from '../context/AuthContext';
import { ProjectDetail } from '../types';
import { apiRequest, formatShortDate } from '../utils/api';

interface ProjectDetailPageProps {
  projectId: number;
  onNavigate: (path: string) => void;
}

export const ProjectDetailPage: React.FC<ProjectDetailPageProps> = ({
  projectId,
  onNavigate,
}) => {
  const { user, loading: authLoading, setIntendedRedirect } = useAuth();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactions
  const [likeBusy, setLikeBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  // Private recommendation form
  const [remark, setRemark] = useState('');
  const [remarkBusy, setRemarkBusy] = useState(false);
  const [remarkSuccess, setRemarkSuccess] = useState('');
  const [remarkError, setRemarkError] = useState('');

  // Report modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate or plagiarized content');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  // Auth gate redirect if visitor lands directly on /projects/:id
  useEffect(() => {
    if (!authLoading && !user) {
      const target = `/projects/${projectId}`;
      setIntendedRedirect(target);
      onNavigate(`/auth?redirect=${encodeURIComponent(target)}`);
    }
  }, [authLoading, user, projectId, setIntendedRedirect, onNavigate]);

  const loadProject = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ project: ProjectDetail }>(`/api/projects/${projectId}`);
      setProject(res.project);
    } catch (err: any) {
      setError(err?.message || 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  }, [projectId, user]);

  useEffect(() => {
    if (user) {
      loadProject();
    }
  }, [user, loadProject]);

  const handleToggleLike = async () => {
    if (!project || likeBusy) return;
    setLikeBusy(true);
    setActionNotice('');
    try {
      const res = await apiRequest<{ liked: boolean; likesCount: number }>(
        `/api/projects/${project.id}/like`,
        { method: 'POST' }
      );
      setProject((prev) =>
        prev ? { ...prev, isLikedByMe: res.liked, likesCount: res.likesCount } : prev
      );
    } catch (err: any) {
      setActionNotice(err?.message || 'Unable to update appreciation.');
    } finally {
      setLikeBusy(false);
    }
  };

  const handleToggleSave = async () => {
    if (!project || saveBusy) return;
    setSaveBusy(true);
    try {
      const res = await apiRequest<{ saved: boolean }>(`/api/projects/${project.id}/save`, {
        method: 'POST',
      });
      setProject((prev) => (prev ? { ...prev, isSavedByMe: res.saved } : prev));
    } catch (err: any) {
      setActionNotice(err?.message || 'Unable to save project.');
    } finally {
      setSaveBusy(false);
    }
  };

  const handleSendRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setRemarkError('');
    setRemarkSuccess('');
    if (remark.trim().length < 10) {
      setRemarkError('Please write at least 10 characters for your private recommendation.');
      return;
    }
    setRemarkBusy(true);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/projects/${project.id}/recommendations`,
        {
          method: 'POST',
          body: JSON.stringify({ remark: remark.trim() }),
        }
      );
      setRemark('');
      setRemarkSuccess(res.message);
    } catch (err: any) {
      setRemarkError(err?.message || 'Could not submit recommendation.');
    } finally {
      setRemarkBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setReportBusy(true);
    try {
      await apiRequest(`/api/projects/${project.id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      setShowReportModal(false);
      setReportDetails('');
      setActionNotice('Thank you. Your report has been queued for administrator review.');
    } catch (err: any) {
      setActionNotice(err?.message || 'Unable to submit report.');
    } finally {
      setReportBusy(false);
    }
  };

  const handleDeleteOwnProject = async () => {
    if (!project) return;
    try {
      await apiRequest(`/api/projects/${project.id}`, { method: 'DELETE' });
      onNavigate('/dashboard');
    } catch (err: any) {
      setActionNotice(err?.message || 'Unable to delete project.');
    }
  };

  if (authLoading || (!user && loading)) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <LegoEngineerLoader
          message="Checking student access..."
          submessage="Preparing innovation documentation."
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <LegoEngineerLoader
          message="Loading innovation details..."
          submessage="Assembling architecture notes, stack specs, and team credits."
        />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <LegoStateIllustration
          kind={error.toLowerCase().includes('not found') ? 'not-found' : 'server-error'}
          action={
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold"
            >
              Back to Innovations
            </button>
          }
        />
      </div>
    );
  }

  const isOwnerOrAdmin = project.isOwner || user?.role === 'admin';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8B6B4F] hover:text-[#5C4033]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Innovations</span>
        </button>

        {isOwnerOrAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate(`/publish?edit=${project.id}`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-xs font-semibold text-[#5C4033] hover:border-[#4A9FC4]"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Project</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteOwnProject}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#5C4033]/30 bg-[#FFFFFF] text-xs font-semibold text-[#5C4033] hover:bg-[#5C4033] hover:text-[#F7F3EB] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {actionNotice && (
        <div
          role="status"
          className="px-4 py-3 rounded-lg bg-[#87CEEB]/20 border border-[#4A9FC4] text-sm text-[#5C4033] font-medium"
        >
          {actionNotice}
        </div>
      )}

      {/* Project Header */}
      <header className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B6B4F]">
          <span className="font-semibold text-[#4A9FC4]">{project.category.name}</span>
          <span aria-hidden="true">·</span>
          <span>
            {project.projectType === 'team'
              ? `Team Project (${project.teamMemberCount} members)`
              : 'Individual Project'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Published {formatShortDate(project.publishedAt || project.createdAt)}</span>
          {project.status !== 'published' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#5C4033] uppercase">{project.status}</span>
            </>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#5C4033] tracking-tight leading-tight text-balance break-words">
          {project.title}
        </h1>

        <p className="text-base sm:text-lg text-[#282522]/85 leading-relaxed max-w-3xl break-words">
          {project.shortDescription}
        </p>

        {/* Action Strip */}
        <div className="pt-4 border-t border-[#E9DDC9] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={likeBusy || project.isOwner}
              onClick={handleToggleLike}
              title={project.isOwner ? 'You cannot like your own project' : 'Appreciate this build'}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition-colors tabular-nums ${
                project.isOwner
                  ? 'bg-[#F7F3EB] border-[#E9DDC9] text-[#8B6B4F] cursor-not-allowed'
                  : project.isLikedByMe
                  ? 'bg-[#4A9FC4] border-[#4A9FC4] text-white'
                  : 'bg-[#FFFFFF] border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4]'
              }`}
            >
              <Star className={`w-4 h-4 ${project.isLikedByMe ? 'fill-white' : ''}`} />
              <span>{project.isLikedByMe ? 'Liked' : 'Like Project'}</span>
              <span className="pl-1 border-l border-current/25">{project.likesCount}</span>
            </button>

            <button
              type="button"
              disabled={saveBusy}
              onClick={handleToggleSave}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                project.isSavedByMe
                  ? 'bg-[#5C4033] border-[#5C4033] text-[#F7F3EB]'
                  : 'bg-[#FFFFFF] border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${project.isSavedByMe ? 'fill-current' : ''}`} />
              <span>{project.isSavedByMe ? 'Saved' : 'Save for Later'}</span>
            </button>
          </div>

          {!project.isOwner && (
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B6B4F] hover:text-[#5C4033]"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report Issue</span>
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Editorial Body */}
        <div className="lg:col-span-8 min-w-0 space-y-6">
          {/* Screenshots if provided */}
          {project.screenshots && project.screenshots.length > 0 && (
            <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#5C4033]">
                Project Visuals
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.screenshots.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={`${project.title} screenshot ${idx + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-48 object-cover rounded-lg border border-[#E9DDC9]"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Innovation Overview */}
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-xl font-bold text-[#5C4033] border-b border-[#E9DDC9] pb-3">
              Innovation Overview
            </h2>

            {project.detailedDescription && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F]">
                  Detailed Overview
                </h3>
                <p className="text-sm sm:text-[15px] text-[#282522] leading-relaxed whitespace-pre-line break-words">
                  {project.detailedDescription}
                </p>
              </div>
            )}

            {project.problemStatement && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F]">
                  Problem Statement
                </h3>
                <p className="text-sm sm:text-[15px] text-[#282522] leading-relaxed whitespace-pre-line break-words">
                  {project.problemStatement}
                </p>
              </div>
            )}

            {project.proposedSolution && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F]">
                  Proposed Solution
                </h3>
                <p className="text-sm sm:text-[15px] text-[#282522] leading-relaxed whitespace-pre-line break-words">
                  {project.proposedSolution}
                </p>
              </div>
            )}

            {project.mainFeatures && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F]">
                  Main Features
                </h3>
                <p className="text-sm sm:text-[15px] text-[#282522] leading-relaxed whitespace-pre-line break-words">
                  {project.mainFeatures}
                </p>
              </div>
            )}

            {(project.realWorldUseCases || project.targetAudience || project.futureImprovements) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-[#E9DDC9]">
                {project.realWorldUseCases && (
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                      Real-World Use Cases
                    </h3>
                    <p className="text-sm text-[#282522] leading-relaxed break-words">
                      {project.realWorldUseCases}
                    </p>
                  </div>
                )}
                {project.targetAudience && (
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                      Target Audience
                    </h3>
                    <p className="text-sm text-[#282522] leading-relaxed break-words">
                      {project.targetAudience}
                    </p>
                  </div>
                )}
                {project.futureImprovements && (
                  <div className="sm:col-span-2 min-w-0">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                      Future Improvements
                    </h3>
                    <p className="text-sm text-[#282522] leading-relaxed break-words">
                      {project.futureImprovements}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Technical Information */}
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#5C4033] border-b border-[#E9DDC9] pb-3">
              Technical Specifications
            </h2>

            {project.technologies.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1.5">
                  Technology Stack
                </h3>
                <p className="font-mono text-sm text-[#5C4033] break-words">
                  {project.technologies.join(' / ')}
                </p>
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {project.programmingLanguages && (
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#8B6B4F]">Programming Languages</dt>
                  <dd className="text-[#282522] mt-0.5 break-words">{project.programmingLanguages}</dd>
                </div>
              )}
              {project.frameworks && (
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#8B6B4F]">Frameworks</dt>
                  <dd className="text-[#282522] mt-0.5 break-words">{project.frameworks}</dd>
                </div>
              )}
              {project.libraries && (
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#8B6B4F]">Libraries</dt>
                  <dd className="text-[#282522] mt-0.5 break-words">{project.libraries}</dd>
                </div>
              )}
              {project.tools && (
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#8B6B4F]">Tools</dt>
                  <dd className="text-[#282522] mt-0.5 break-words">{project.tools}</dd>
                </div>
              )}
              {project.hardwareComponents && (
                <div className="sm:col-span-2 min-w-0">
                  <dt className="text-xs font-semibold text-[#8B6B4F]">Hardware Components</dt>
                  <dd className="text-[#282522] mt-0.5 break-words">{project.hardwareComponents}</dd>
                </div>
              )}
              {project.softwareRequirements && (
                <div className="sm:col-span-2 min-w-0">
                  <dt className="text-xs font-semibold text-[#8B6B4F]">Software Requirements</dt>
                  <dd className="text-[#282522] mt-0.5 break-words">{project.softwareRequirements}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Usage Instructions */}
          {(project.howItWorks ||
            project.installationInstructions ||
            project.setupRequirements ||
            project.usageSteps) && (
            <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#5C4033] border-b border-[#E9DDC9] pb-3">
                How to Use &amp; Setup
              </h2>

              {project.howItWorks && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                    Architecture &amp; Working
                  </h3>
                  <p className="text-sm text-[#282522] leading-relaxed whitespace-pre-line break-words">
                    {project.howItWorks}
                  </p>
                </div>
              )}
              {project.setupRequirements && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                    Setup Requirements
                  </h3>
                  <p className="text-sm text-[#282522] leading-relaxed whitespace-pre-line break-words">
                    {project.setupRequirements}
                  </p>
                </div>
              )}
              {project.installationInstructions && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                    Installation Instructions
                  </h3>
                  <pre className="p-4 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-xs font-mono text-[#282522] max-w-full overflow-x-auto whitespace-pre-wrap break-words">
                    {project.installationInstructions}
                  </pre>
                </div>
              )}
              {project.usageSteps && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6B4F] mb-1">
                    Step-by-Step Usage
                  </h3>
                  <p className="text-sm text-[#282522] leading-relaxed whitespace-pre-line break-words">
                    {project.usageSteps}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Private Recommendations Section */}
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#4A9FC4]" />
              <h2 className="font-display text-xl font-bold text-[#5C4033]">
                Private Recommendations
              </h2>
            </div>

            {project.isOwner ? (
              <div className="space-y-4">
                <p className="text-xs text-[#8B6B4F]">
                  Visible only to you (the creator) and platform moderators.
                </p>
                {project.recommendations.length === 0 ? (
                  <LegoStateIllustration kind="no-recommendations" />
                ) : (
                  <div className="divide-y divide-[#E9DDC9]">
                    {project.recommendations.map((rec) => (
                      <div key={rec.id} className="py-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[#8B6B4F]">
                          <span className="font-semibold text-[#5C4033]">
                            {rec.senderName}
                            {rec.senderCollege ? ` · ${rec.senderCollege}` : ''}
                          </span>
                          <span>{formatShortDate(rec.createdAt)}</span>
                        </div>
                        <p className="text-sm text-[#282522] leading-relaxed">{rec.remark}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSendRecommendation} className="space-y-3">
                <p className="text-xs text-[#8B6B4F] leading-relaxed">
                  Send private constructive feedback, mentorship notes, or collaboration remarks
                  directly to <strong>{project.publisher.fullName}</strong>. Remarks are strictly
                  private and never shown publicly.
                </p>
                {remarkError && (
                  <p className="text-xs font-medium text-[#5C4033]">{remarkError}</p>
                )}
                {remarkSuccess && (
                  <p className="text-xs font-medium text-[#4A9FC4]">{remarkSuccess}</p>
                )}
                <label htmlFor="private-remark" className="sr-only">
                  Private recommendation message
                </label>
                <textarea
                  id="private-remark"
                  rows={3}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Write a private recommendation or technical remark for the creator..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm text-[#282522] focus:outline-none focus:border-[#4A9FC4]"
                />
                <button
                  type="submit"
                  disabled={remarkBusy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold hover:bg-[#4A3329] disabled:opacity-60 transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-[#87CEEB]" />
                  <span>{remarkBusy ? 'Sending...' : 'Send Private Recommendation'}</span>
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Right Sidebar: Resources, Team & Publisher Info */}
        <aside className="lg:col-span-4 min-w-0 space-y-6">
          {/* Project Resources */}
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#5C4033]">
              Project Resources
            </h2>
            <div className="space-y-2.5 text-sm">
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Github className="w-4 h-4" />
                    <span>GitHub Repository</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#8B6B4F]" />
                </a>
              )}
              {project.deployedUrl && (
                <a
                  href={project.deployedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Globe className="w-4 h-4 text-[#4A9FC4]" />
                    <span>Live Deployment</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#8B6B4F]" />
                </a>
              )}
              {project.documentationUrl && (
                <a
                  href={project.documentationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <FileText className="w-4 h-4" />
                    <span>Documentation</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#8B6B4F]" />
                </a>
              )}
              {project.demoVideoUrl && (
                <a
                  href={project.demoVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Video className="w-4 h-4 text-[#4A9FC4]" />
                    <span>Demo Video</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#8B6B4F]" />
                </a>
              )}
              {!project.githubUrl &&
                !project.deployedUrl &&
                !project.documentationUrl &&
                !project.demoVideoUrl && (
                  <p className="text-xs text-[#8B6B4F]">No external links provided.</p>
                )}
            </div>
          </section>

          {/* Development Team */}
          {project.projectType === 'team' && (
            <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#4A9FC4]" />
                <h2 className="font-display text-base font-bold text-[#5C4033]">
                  Development Team ({project.teamMemberCount})
                </h2>
              </div>
              {project.teamLeaderName && (
                <div className="pb-2 border-b border-[#E9DDC9] text-xs">
                  <span className="text-[#8B6B4F]">Team Leader: </span>
                  <span className="font-semibold text-[#5C4033]">{project.teamLeaderName}</span>
                  {project.teamLeaderDepartment && (
                    <span className="text-[#8B6B4F]"> · {project.teamLeaderDepartment}</span>
                  )}
                </div>
              )}
              <ul className="space-y-2.5">
                {project.teamMembers.map((m, idx) => (
                  <li key={idx} className="text-xs flex items-start justify-between gap-2">
                    <div>
                      {m.memberUserId ? (
                        <button
                          type="button"
                          onClick={() => onNavigate(`/profile/${m.memberUserId}`)}
                          className="font-semibold text-[#4A9FC4] hover:underline text-left"
                        >
                          {m.name}
                        </button>
                      ) : (
                        <span className="font-semibold text-[#5C4033]">{m.name}</span>
                      )}
                      <p className="text-[#8B6B4F]">
                        {[m.department, m.rollNumber].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-[#8B6B4F] capitalize">
                      {m.role}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Publisher Information (Respects Privacy Settings) */}
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#5C4033]">
              Publisher Profile
            </h2>
            <div className="flex items-center gap-3 min-w-0">
              {project.publisher.avatarUrl ? (
                <img
                  src={project.publisher.avatarUrl}
                  alt={project.publisher.fullName}
                  className="w-12 h-12 rounded-full object-cover border border-[#E9DDC9] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#5C4033] text-[#F7F3EB] flex items-center justify-center font-display font-bold text-base shrink-0">
                  {project.publisher.fullName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onNavigate(`/profile/${project.publisher.id}`)}
                  className="font-display font-bold text-[#5C4033] hover:text-[#4A9FC4] transition-colors text-left break-words max-w-full"
                >
                  {project.publisher.fullName}
                </button>
                <p className="text-xs text-[#8B6B4F] break-words">{project.publisher.collegeName}</p>
                <p className="text-xs text-[#8B6B4F] break-words">{project.publisher.department}</p>
              </div>
            </div>

            {project.publisher.bio && (
              <p className="text-xs text-[#282522]/85 leading-relaxed break-words">{project.publisher.bio}</p>
            )}

            <dl className="space-y-1.5 text-xs border-t border-[#E9DDC9] pt-3">
              {project.publisher.rollNumber && (
                <div className="flex justify-between gap-2 min-w-0">
                  <dt className="text-[#8B6B4F] shrink-0">Roll Number</dt>
                  <dd className="font-mono text-[#5C4033] break-all">{project.publisher.rollNumber}</dd>
                </div>
              )}
              {project.publisher.email && (
                <div className="flex justify-between gap-2 min-w-0">
                  <dt className="text-[#8B6B4F] shrink-0">Email</dt>
                  <dd className="text-[#5C4033] truncate min-w-0">{project.publisher.email}</dd>
                </div>
              )}
              {project.publisher.mobileNumber && (
                <div className="flex justify-between gap-2 min-w-0">
                  <dt className="text-[#8B6B4F] shrink-0">Mobile</dt>
                  <dd className="font-mono text-[#5C4033] break-all">{project.publisher.mobileNumber}</dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
              {project.publisher.linkedinUrl && (
                <a
                  href={project.publisher.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#4A9FC4] hover:underline"
                >
                  LinkedIn
                </a>
              )}
              {project.publisher.githubUrl && (
                <a
                  href={project.publisher.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#5C4033] hover:underline"
                >
                  GitHub
                </a>
              )}
              {project.publisher.portfolioUrl && (
                <a
                  href={project.publisher.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#5C4033] hover:underline"
                >
                  Portfolio
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate(`/profile/${project.publisher.id}`)}
                className="text-[#8B6B4F] hover:text-[#5C4033] ml-auto"
              >
                Full Profile
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-[#FFFFFF] border border-[#E9DDC9] p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#5C4033]">Report Project</h3>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label htmlFor="rp-reason" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Reason
                </label>
                <select
                  id="rp-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm"
                >
                  <option value="Inaccurate or plagiarized content">
                    Inaccurate or plagiarized content
                  </option>
                  <option value="Broken or malicious external links">
                    Broken or malicious external links
                  </option>
                  <option value="Inappropriate language or spam">
                    Inappropriate language or spam
                  </option>
                </select>
              </div>
              <div>
                <label htmlFor="rp-details" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Additional Context
                </label>
                <textarea
                  id="rp-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide specific details for moderators..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E9DDC9] text-xs font-semibold text-[#5C4033]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold"
                >
                  {reportBusy ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
