import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Eye,
  Users,
  Crown,
  Heart, 
  Bookmark, 
  AlertTriangle, 
  ExternalLink, 
  Github, 
  Globe, 
  Cpu, 
  Calendar, 
  Mail, 
  Phone, 
  Linkedin, 
  Edit, 
  Trash2, 
  MessageSquarePlus, 
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { RecommendationModal } from '../components/project/RecommendationModal';
import { ReportModal } from '../components/project/ReportModal';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { api } from '../services/api';
import { ShareMenu } from '../components/social/ShareMenu';
import { CommentsSection } from '../components/social/CommentsSection';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isStudent, setReturnUrl } = useAuth();
  const { 
    getProject, 
    likeProject, 
    isLikedByUser, 
    saveProject, 
    isSavedByUser,
    deleteProject 
  } = useProjects();

  const [recModalOpen, setRecModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Visitor check rule: If not authenticated, redirect to login with returnUrl
  useEffect(() => {
    if (!isAuthenticated && id) {
      setReturnUrl(`/project/${id}`);
      navigate(`/login?redirect=/project/${id}`);
    }
  }, [isAuthenticated, id, navigate, setReturnUrl]);

  // Count me as a visitor (only my first visit counts)
  const [visitors, setVisitors] = useState<{ id: string; n: number } | null>(null);
  useEffect(() => {
    if (!isAuthenticated || !id) return;
    api.projects
      .view(id)
      .then((r) => r.counted && r.visitors && setVisitors({ id, n: r.visitors }))
      .catch(() => undefined);
  }, [isAuthenticated, id]);

  // Signed-out visitors are being sent to sign in (effect above); don't flash the page
  if (!id || !isAuthenticated) return null;
  const project = getProject(id);

  if (!project) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <LegoEmptyState
          type="404"
          title="Project not found"
          description="This project doesn’t exist or has been removed."
          actionLabel="Go to projects"
          actionLink="/"
        />
      </div>
    );
  }

  const isLiked = isLikedByUser(project.id);
  const isSaved = isSavedByUser(project.id);
  const isOwner = user?.id === project.publisherId;

  const handleLike = () => {
    if (isOwner) {
      alert("You cannot like your own published innovation.");
      return;
    }
    likeProject(project.id).catch((err: any) => {
      alert(err.message || "Failed to update like");
    });
  };

  const handleSave = () => {
    saveProject(project.id).catch((err: any) => {
      alert(err.message || "Failed to save project");
    });
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
      try {
        await deleteProject(project.id);
        navigate('/dashboard');
      } catch (err: any) {
        alert(err.message || "Failed to delete project");
      }
    }
  };

  const formattedDate = new Date(project.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-soil-200">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-soil-600 hover:text-soil-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Innovations</span>
        </Link>

        {/* Owner / Admin Management Buttons */}
        <div className="flex items-center gap-2">
          <ShareMenu
            projectId={project.id}
            title={project.title}
            canShareToCircle={isStudent && project.status === 'published'}
            className="p-2 rounded-lg border border-soil-200 text-soil-700 hover:bg-soil-100 transition-colors text-xs flex items-center gap-1.5"
          />

          {(isOwner || isAdmin) && (
            <>
              <Link
                to={`/edit/${project.id}`}
                className="p-2 rounded-lg border border-soil-200 text-soil-800 hover:bg-soil-100 transition-colors text-xs flex items-center gap-1.5 font-semibold"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Project</span>
              </Link>
              <button
                onClick={handleDelete}
                className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors text-xs flex items-center gap-1.5 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}

          {isStudent && !isOwner && (
            <button
              onClick={() => setReportModalOpen(true)}
              className="p-2 rounded-lg text-soil-400 hover:text-red-600 hover:bg-red-50 transition-colors text-xs"
              title="Report inappropriate content"
            >
              <AlertTriangle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* --- SECTION 1: PROJECT HEADER --- */}
      <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle mb-8">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-soil-100 text-soil-800 rounded-md">
            {project.category}
          </span>
          {project.featured && (
            <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider bg-sky-100 text-sky-800 rounded-md">
              Featured Innovation
            </span>
          )}
          <span className="text-xs text-soil-400 ml-auto flex items-center gap-3">
            {(() => {
              const n = visitors?.id === project.id ? Math.max(visitors.n, project.viewsCount ?? 0) : project.viewsCount ?? 0;
              return (
                <span className="flex items-center gap-1" title="Each person is counted once">
                  <Eye className="w-3.5 h-3.5" />
                  {n} {n === 1 ? 'visitor' : 'visitors'}
                </span>
              );
            })()}
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formattedDate}
            </span>
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-soil-950 font-display tracking-tight leading-snug mb-4">
          {project.title}
        </h1>

        <p className="text-base sm:text-lg text-soil-700 leading-relaxed font-normal mb-6 whitespace-pre-line">
          {project.shortDescription}
        </p>

        {/* Primary Action Interaction Bar */}
        <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-soil-100">
          {/* Like Button */}
          <button
            onClick={handleLike}
            disabled={!isStudent}
            title={isStudent ? undefined : 'Only registered innovators can star projects'}
            className={`disabled:cursor-default flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm ${
              isLiked
                ? 'bg-red-50 text-red-600 border border-red-300'
                : 'bg-soil-50 text-soil-800 border border-soil-200 hover:bg-soil-100'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-600' : ''}`} />
            <span>{project.likesCount} {project.likesCount === 1 ? 'Star' : 'Stars'}</span>
          </button>

          {/* Save / Bookmark Button */}
          {isStudent && (
          <button
            onClick={handleSave}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              isSaved
                ? 'bg-sky-50 text-sky-800 border-sky-300'
                : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-sky-700' : ''}`} />
            <span>{isSaved ? 'Saved' : 'Save for Later'}</span>
          </button>
          )}

          {/* Submit Private Recommendation Button */}
          {isStudent && !isOwner && (
            <button
              onClick={() => setRecModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-sky-600 text-cream-100 hover:bg-sky-700 transition-colors shadow-sm ml-auto"
            >
              <MessageSquarePlus className="w-4 h-4 text-sky-300" />
              <span>Submit Private Recommendation</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Left Details & Right Publisher / Resources sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (2 Cols): Comprehensive Technical Breakdown */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Problem & Solution */}
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-6">
            <h2 className="text-xl font-bold text-soil-950 font-display tracking-tight border-b border-soil-100 pb-3">
              Problem &amp; Solution
            </h2>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">Problem Statement</h3>
              <p className="text-sm text-soil-800 leading-relaxed whitespace-pre-line bg-[#FAFAFA] p-4 rounded-xl border border-soil-200/80">
                {project.problemStatement}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">Solution</h3>
              <p className="text-sm text-soil-800 leading-relaxed whitespace-pre-line">{project.proposedSolution}</p>
            </div>
          </div>

          {/* Technologies & Tools */}
          {(project.technologies.length > 0 || (project.tools?.length ?? 0) > 0) && (
            <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5">
              <h2 className="text-xl font-bold text-soil-950 font-display tracking-tight border-b border-soil-100 pb-3">
                Technologies &amp; Tools
              </h2>
              {project.technologies.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">Technologies</h3>
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span key={tech} className="px-3 py-1 text-xs font-mono font-medium bg-[#FAFAFA] border border-soil-200 text-soil-900 rounded-md">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {project.tools && project.tools.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">Used Tools</h3>
                  <div className="flex flex-wrap gap-2">
                    {project.tools.map((tool) => (
                      <span key={tool} className="px-3 py-1 text-xs font-mono font-medium bg-amber-50 border border-amber-200 text-amber-900 rounded-md">
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <CommentsSection projectId={project.id} publisherId={project.publisherId} open={project.status === 'published'} />

        </div>

        {/* Right Column (1 Col): Resources, Team, Publisher Profile */}
        <div className="space-y-6">
          
          {/* --- SECTION 5: PROJECT RESOURCES --- */}
          <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display border-b border-soil-100 pb-2">
              Project Resources
            </h3>

            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-soil-200 hover:border-soil-400 hover:bg-soil-50 transition-colors text-xs font-semibold text-soil-900 group"
              >
                <div className="flex items-center gap-2.5">
                  <Github className="w-4 h-4 text-soil-700" />
                  <span>GitHub Repository</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-soil-400 group-hover:translate-x-0.5 transition-transform" />
              </a>
            )}

            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-sky-200 bg-sky-50/50 hover:bg-sky-50 transition-colors text-xs font-semibold text-sky-900 group"
              >
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-sky-600" />
                  <span>Deployed Project</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-sky-600 group-hover:translate-x-0.5 transition-transform" />
              </a>
            )}

            {!project.githubUrl && !project.liveUrl && (
              <p className="text-xs text-soil-500">No links shared for this innovation.</p>
            )}
          </div>

          {/* --- TEAM --- */}
          {project.isTeamProject && !!project.teamMembers?.length && (
            <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display border-b border-soil-100 pb-2 flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-600" />
                Team ({project.teamMembers.length})
              </h3>
              <ul className="space-y-2.5">
                {project.teamMembers.map((m, i) => {
                  const avatar = m.isLeader ? project.publisherAvatar : m.avatarUrl;
                  const body = (
                    <>
                      <div className="w-9 h-9 rounded-full bg-soil-200 overflow-hidden border border-soil-200 shrink-0 flex items-center justify-center text-xs font-bold text-soil-700">
                        {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : m.name[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-soil-900 truncate">{m.name}</p>
                        <p className="text-[11px] text-soil-500 truncate">{m.department}</p>
                      </div>
                      {m.isLeader && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                          <Crown className="w-3 h-3" /> Leader
                        </span>
                      )}
                    </>
                  );
                  return (
                    <li key={m.userId ?? i}>
                      {m.userId ? (
                        <Link to={`/profile/${m.userId}`} className="flex items-center gap-3 rounded-lg -m-1 p-1 hover:bg-soil-50">
                          {body}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* --- SECTION 7: PUBLISHER PROFILE INFORMATION --- */}
          <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display border-b border-soil-100 pb-2">
              Published By
            </h3>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-soil-200 overflow-hidden border border-soil-300 shrink-0">
                {project.publisherAvatar ? (
                  <img src={project.publisherAvatar} alt={project.publisherName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-soil-700">
                    {project.publisherName[0]}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <Link
                  to={`/profile/${project.publisherId}`}
                  className="font-bold text-soil-900 text-sm hover:text-sky-700 transition-colors block truncate"
                >
                  {project.publisherName}
                </Link>
                <p className="text-xs text-soil-600 truncate">{project.publisherCollege}</p>
                <p className="text-[11px] text-soil-400 truncate">{project.publisherDepartment}</p>
              </div>
            </div>

            <Link
              to={`/profile/${project.publisherId}`}
              className="w-full py-2 px-3 rounded-lg border border-soil-200 text-soil-800 text-xs font-semibold text-center block hover:bg-soil-50 transition-colors"
            >
              View Full Student Profile →
            </Link>
          </div>

        </div>
      </div>

      {/* Private Recommendation Modal */}
      <RecommendationModal
        projectId={project.id}
        projectTitle={project.title}
        isOpen={recModalOpen}
        onClose={() => setRecModalOpen(false)}
      />

      {/* Report Modal */}
      <ReportModal
        projectId={project.id}
        projectTitle={project.title}
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
      />

    </div>
  );
};
