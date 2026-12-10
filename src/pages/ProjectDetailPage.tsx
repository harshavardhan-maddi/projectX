import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Heart, 
  Bookmark, 
  Share2, 
  AlertTriangle, 
  ExternalLink, 
  Github, 
  Globe, 
  FileText, 
  Video, 
  Cpu, 
  Users, 
  User as UserIcon, 
  Calendar, 
  Mail, 
  Phone, 
  Linkedin, 
  Edit, 
  Trash2, 
  MessageSquarePlus, 
  CheckCircle2, 
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { RecommendationModal } from '../components/project/RecommendationModal';
import { ReportModal } from '../components/project/ReportModal';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { api } from '../services/api';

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
  const [copiedLink, setCopiedLink] = useState(false);

  // Visitor check rule: If not authenticated, redirect to login with returnUrl
  useEffect(() => {
    if (!isAuthenticated && id) {
      setReturnUrl(`/project/${id}`);
      navigate(`/login?redirect=/project/${id}`);
    }
  }, [isAuthenticated, id, navigate, setReturnUrl]);

  // Count one view per visit
  useEffect(() => {
    if (isAuthenticated && id) api.projects.view(id).catch(() => undefined);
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

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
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
          {copiedLink && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
              Link copied!
            </span>
          )}
          <button
            onClick={handleShare}
            className="p-2 rounded-lg border border-soil-200 text-soil-700 hover:bg-soil-100 transition-colors text-xs flex items-center gap-1.5"
            title="Share innovation URL"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>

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
          <span className="inline-flex items-center gap-1 text-xs font-medium text-soil-600 bg-sand-light px-2.5 py-1 rounded-md">
            {project.isTeamProject ? <Users className="w-3.5 h-3.5" /> : <UserIcon className="w-3.5 h-3.5" />}
            <span>{project.isTeamProject ? `Team Project (${project.teamMembers?.length || 'Collab'})` : 'Individual Project'}</span>
          </span>
          {project.featured && (
            <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider bg-sky-100 text-sky-800 rounded-md">
              Featured Innovation
            </span>
          )}
          <span className="text-xs text-soil-400 ml-auto flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {formattedDate}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-soil-950 font-display tracking-tight leading-snug mb-4">
          {project.title}
        </h1>

        <p className="text-base sm:text-lg text-soil-700 leading-relaxed font-normal mb-6">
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
          
          {/* Screenshots Gallery if available */}
          {project.screenshots && project.screenshots.length > 0 && (
            <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle">
              <h2 className="text-base font-bold text-soil-900 font-display mb-4">
                Project Screenshots & Demonstrations
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.screenshots.map((img, idx) => (
                  <div key={idx} className="rounded-xl overflow-hidden border border-soil-200 bg-soil-50 aspect-video">
                    <img src={img} alt={`${project.title} screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- SECTION 2: INNOVATION OVERVIEW --- */}
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-6">
            <h2 className="text-xl font-bold text-soil-950 font-display tracking-tight border-b border-soil-100 pb-3">
              Innovation Architecture & Problem Statement
            </h2>

            {/* Problem Statement */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">
                Problem Statement
              </h3>
              <p className="text-sm text-soil-800 leading-relaxed bg-[#FAFAFA] p-4 rounded-xl border border-soil-200/80">
                {project.problemStatement}
              </p>
            </div>

            {/* Proposed Solution */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">
                Proposed Solution & Methodology
              </h3>
              <p className="text-sm text-soil-800 leading-relaxed">
                {project.proposedSolution}
              </p>
            </div>

            {/* Key Features */}
            {project.features && project.features.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">
                  Key Features & Innovation Highlights
                </h3>
                <ul className="space-y-2 text-sm text-soil-800">
                  {project.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Detailed Description */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">
                Detailed Implementation Notes
              </h3>
              <p className="text-sm text-soil-700 leading-relaxed whitespace-pre-line">
                {project.detailedDescription}
              </p>
            </div>

            {/* Real World Use Cases */}
            {project.realWorldUseCases && project.realWorldUseCases.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">
                  Real-World Use Cases
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {project.realWorldUseCases.map((uc, idx) => (
                    <div key={idx} className="p-3 bg-white border border-soil-200 rounded-lg text-soil-800">
                      • {uc}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Target Audience & Future Improvements */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-soil-100 text-xs">
              <div>
                <span className="font-bold uppercase tracking-wider text-soil-500 block mb-1">Target Audience</span>
                <p className="text-soil-700">{project.targetAudience}</p>
              </div>
              {project.futureImprovements && (
                <div>
                  <span className="font-bold uppercase tracking-wider text-soil-500 block mb-1">Future Roadmap</span>
                  <p className="text-soil-700">{project.futureImprovements}</p>
                </div>
              )}
            </div>
          </div>

          {/* --- SECTION 3: TECHNICAL INFORMATION --- */}
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5">
            <h2 className="text-xl font-bold text-soil-950 font-display tracking-tight border-b border-soil-100 pb-3">
              Technical Stack & Components
            </h2>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">
                Complete Technology Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 text-xs font-mono font-medium bg-[#FAFAFA] border border-soil-200 text-soil-900 rounded-md"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Hardware Components if applicable */}
            {project.hardwareComponents && project.hardwareComponents.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">
                  Hardware Modules & Microcontrollers
                </h3>
                <div className="flex flex-wrap gap-2">
                  {project.hardwareComponents.map((hw, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 text-xs font-mono font-medium bg-amber-50 border border-amber-200 text-amber-900 rounded-md"
                    >
                      {hw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Frameworks & Libraries */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
              {project.frameworks && project.frameworks.length > 0 && (
                <div>
                  <span className="font-bold uppercase tracking-wider text-soil-500 block mb-1">Frameworks</span>
                  <p className="font-mono text-soil-800">{project.frameworks.join(', ')}</p>
                </div>
              )}
              {project.tools && project.tools.length > 0 && (
                <div>
                  <span className="font-bold uppercase tracking-wider text-soil-500 block mb-1">Tools & CAD</span>
                  <p className="font-mono text-soil-800">{project.tools.join(', ')}</p>
                </div>
              )}
            </div>
          </div>

          {/* --- SECTION 4: HOW TO USE / DEPLOYMENT --- */}
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5">
            <h2 className="text-xl font-bold text-soil-950 font-display tracking-tight border-b border-soil-100 pb-3">
              How It Works & Setup Instructions
            </h2>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">
                Execution Workflow
              </h3>
              <p className="text-sm text-soil-700 leading-relaxed whitespace-pre-line">
                {project.howItWorks}
              </p>
            </div>

            {project.installationInstructions && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-1.5 font-display">
                  Installation / Terminal Instructions
                </h3>
                <pre className="p-4 bg-[#171717] text-[#D4D4D4] rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">
                  {project.installationInstructions}
                </pre>
              </div>
            )}

            {project.stepByStepUsage && project.stepByStepUsage.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-soil-500 mb-2 font-display">
                  Step-by-Step Usage Guide
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-soil-800 leading-relaxed">
                  {project.stepByStepUsage.map((step, idx) => (
                    <li key={idx} className="pl-1">{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>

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
                  <span>Live Deployed Project</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-sky-600 group-hover:translate-x-0.5 transition-transform" />
              </a>
            )}

            {project.documentationUrl && (
              <a
                href={project.documentationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-soil-200 hover:border-soil-400 hover:bg-soil-50 transition-colors text-xs font-semibold text-soil-900 group"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-soil-700" />
                  <span>Documentation</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-soil-400 group-hover:translate-x-0.5 transition-transform" />
              </a>
            )}

            {project.demoVideoUrl && (
              <a
                href={project.demoVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-soil-200 hover:border-soil-400 hover:bg-soil-50 transition-colors text-xs font-semibold text-soil-900 group"
              >
                <div className="flex items-center gap-2.5">
                  <Video className="w-4 h-4 text-red-600" />
                  <span>Demonstration Video</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-soil-400 group-hover:translate-x-0.5 transition-transform" />
              </a>
            )}
          </div>

          {/* --- SECTION 6: DEVELOPMENT TEAM --- */}
          {project.isTeamProject && project.teamMembers && project.teamMembers.length > 0 && (
            <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display border-b border-soil-100 pb-2 flex items-center justify-between">
                <span>Development Team</span>
                <span className="text-xs text-soil-500 font-mono font-normal">
                  {project.teamMembers.length} members
                </span>
              </h3>

              <div className="space-y-2.5">
                {project.teamMembers.map((member, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-[#FAFAFA] border border-soil-200 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-soil-900">
                        {member.name} {member.isLeader && <span className="text-[10px] text-sky-700 font-bold ml-1">(Lead)</span>}
                      </p>
                      <p className="text-[11px] text-soil-500">{member.department}</p>
                    </div>
                    {member.userId ? (
                      <Link
                        to={`/profile/${member.userId}`}
                        className="text-[10px] text-sky-700 font-semibold hover:underline"
                      >
                        Profile →
                      </Link>
                    ) : (
                      <span className="text-[10px] text-soil-400 font-mono">{member.rollNumber}</span>
                    )}
                  </div>
                ))}
              </div>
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
