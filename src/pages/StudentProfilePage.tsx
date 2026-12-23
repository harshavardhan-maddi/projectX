import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Mail, 
  Phone, 
  Hash, 
  Linkedin, 
  Github, 
  Globe, 
  Heart, 
  Layers, 
  Users, 
  Building2, 
  GraduationCap, 
  ShieldAlert,
  MessageCircle,
  ArrowLeft
} from 'lucide-react';
import { api } from '../services/api';
import { User, ConnectionStatus } from '../types';
import { ConnectButton } from '../components/social/ConnectButton';
import { useLive, useOnChange } from '../context/LiveContext';
import { useProjects } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { ProjectCard } from '../components/project/ProjectCard';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';

export const StudentProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser, isStudent } = useAuth();
  const { projects } = useProjects();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [connection, setConnection] = useState<{ status: ConnectionStatus; connectionCount: number } | null>(null);

  // Where I stand with this innovator, and how many connections they have (innovators only)
  const [connectionTick, setConnectionTick] = useState(0);
  useEffect(() => {
    if (!id || !isStudent) return setConnection(null);
    let cancelled = false;
    api.connections
      .status(id)
      .then((c) => !cancelled && setConnection(c))
      .catch(() => !cancelled && setConnection(null));
    return () => {
      cancelled = true;
    };
  }, [id, isStudent, connectionTick]);

  // They accepted or sent a request: update the button without a refresh
  const { pulse } = useLive();
  useOnChange(pulse?.connections?.sig, () => setConnectionTick((t) => t + 1));

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoadingProfile(true);
    api.users
      .get(id)
      .then((u) => !cancelled && setProfileUser(u))
      .catch(() => !cancelled && setProfileUser(null))
      .finally(() => !cancelled && setLoadingProfile(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loadingProfile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 flex justify-center" aria-busy="true">
        <div className="w-8 h-8 rounded-full border-2 border-soil-200 border-t-sky-600 animate-spin" />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <LegoEmptyState
          type="404"
          title="Profile not found"
          description="This profile doesn’t exist or has been removed."
          actionLabel="Go to projects"
          actionLink="/"
        />
      </div>
    );
  }

  const isSelf = currentUser?.id === profileUser.id;

  // Published projects authored by this user
  const authoredProjects = projects.filter(
    p => p.publisherId === profileUser.id && (p.status === 'published' || isSelf)
  );

  // Team projects where this user was a participating team member (giving them credit!)
  const teamParticipations = projects.filter(
    p => p.isTeamProject && 
         p.publisherId !== profileUser.id && 
         p.teamMembers?.some(m => m.name.toLowerCase() === profileUser.name.toLowerCase() || m.userId === profileUser.id)
  );

  // Total likes received across all their authored innovations
  const totalLikesReceived = authoredProjects.reduce((acc, p) => acc + p.likesCount, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Back button */}
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-soil-600 hover:text-soil-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Innovations</span>
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle mb-8 relative">
        <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
          
          {/* Avatar & Core Bio */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden bg-soil-200 border-2 border-soil-300 shadow-sm shrink-0">
              <img
                src={profileUser.avatarUrl || '/avatars/innovators/01.svg'}
                alt={profileUser.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-soil-950 font-display">
                  {profileUser.name}
                </h1>
                {profileUser.role === 'admin' || profileUser.role === 'college' || profileUser.role === 'department' ? (
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-sky-700 text-sky-200">
                    {profileUser.role === 'admin' ? 'Administrator' : profileUser.role === 'college' ? 'College' : 'Department'}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-soil-100 text-soil-800">
                    Student Creator
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-soil-700 font-medium flex items-center gap-1.5 mb-1">
                <Building2 className="w-3.5 h-3.5 text-soil-500" />
                <span>{profileUser.college}</span>
              </p>

              <p className="text-xs text-soil-500 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-soil-400" />
                <span>{profileUser.department}</span>
              </p>

              {!isSelf && profileUser.role === 'student' && connection && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {connection.status === 'connected' && (
                    <Link
                      to={`/chat/${profileUser.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-soil-900 text-white hover:bg-soil-800"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Message
                    </Link>
                  )}
                  <ConnectButton
                    userId={profileUser.id}
                    userName={profileUser.name}
                    status={connection.status}
                    onChange={(status) =>
                      setConnection((c) =>
                        c && {
                          status,
                          connectionCount:
                            c.connectionCount + (status === 'connected' ? 1 : 0) - (c.status === 'connected' ? 1 : 0),
                        },
                      )
                    }
                  />
                </div>
              )}

              {profileUser.bio && (
                <p className="text-xs sm:text-sm text-soil-600 mt-3 max-w-xl leading-relaxed">
                  {profileUser.bio}
                </p>
              )}
            </div>
          </div>

          {/* Quick Stats Banner */}
          <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-soil-100 pt-4 md:pt-0 md:pl-6 shrink-0">
            <div className="text-center">
              <span className="text-2xl font-bold text-soil-950 font-display block leading-none">
                {authoredProjects.length}
              </span>
              <span className="text-[11px] font-medium text-soil-500 mt-1 block">
                Published
              </span>
            </div>

            <div className="h-8 w-px bg-soil-200"></div>

            <div className="text-center">
              <span className="text-2xl font-bold text-red-600 font-display block leading-none">
                {totalLikesReceived}
              </span>
              <span className="text-[11px] font-medium text-soil-500 mt-1 block">
                Stars Received
              </span>
            </div>

            <div className="h-8 w-px bg-soil-200"></div>

            <div className="text-center">
              <span className="text-2xl font-bold text-sky-700 font-display block leading-none">
                {teamParticipations.length}
              </span>
              <span className="text-[11px] font-medium text-soil-500 mt-1 block">
                Team Collabs
              </span>
            </div>

            {connection && profileUser.role === 'student' && (
              <>
                <div className="h-8 w-px bg-soil-200"></div>
                {isSelf ? (
                  <Link to="/circle?tab=connections" className="text-center group">
                    <span className="text-2xl font-bold text-emerald-700 font-display block leading-none">
                      {connection.connectionCount}
                    </span>
                    <span className="text-[11px] font-medium text-soil-500 mt-1 block group-hover:text-soil-800">
                      Connections
                    </span>
                  </Link>
                ) : (
                  <div className="text-center">
                    <span className="text-2xl font-bold text-emerald-700 font-display block leading-none">
                      {connection.connectionCount}
                    </span>
                    <span className="text-[11px] font-medium text-soil-500 mt-1 block">Connections</span>
                  </div>
                )}
              </>
            )}
          </div>

        </div>

        {/* Contact & Professional Links (Honoring User Privacy Settings!) */}
        <div className="mt-6 pt-5 border-t border-soil-100 flex flex-wrap items-center justify-between gap-4 text-xs">
          
          {/* Privacy Controlled Contact Info */}
          <div className="flex flex-wrap items-center gap-4 text-soil-700">
            {/* Roll Number - shown only if allowed or self */}
            {(profileUser.privacySettings.showRollNumber || isSelf) && (
              <span className="flex items-center gap-1 font-mono text-[11px] bg-soil-50 border border-soil-200 px-2 py-1 rounded">
                <Hash className="w-3 h-3 text-soil-500" />
                <span>{profileUser.rollNumber}</span>
              </span>
            )}

            {/* Email - shown only if allowed or self */}
            {(profileUser.privacySettings.showEmail || isSelf) && (
              <a
                href={`mailto:${profileUser.email}`}
                className="flex items-center gap-1 hover:text-sky-700 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-soil-500" />
                <span>{profileUser.email}</span>
              </a>
            )}

            {/* Mobile - shown only if allowed or self */}
            {(profileUser.privacySettings.showMobile || isSelf) && profileUser.mobile && (
              <span className="flex items-center gap-1 text-soil-600">
                <Phone className="w-3.5 h-3.5 text-soil-500" />
                <span>{profileUser.mobile}</span>
              </span>
            )}
          </div>

          {/* Professional Links */}
          <div className="flex items-center gap-2">
            {profileUser.githubUrl && (
              <a
                href={profileUser.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-soil-50 hover:bg-soil-100 text-soil-700 transition-colors"
                title="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
            )}
            {profileUser.linkedinUrl && (
              <a
                href={profileUser.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-soil-50 hover:bg-soil-100 text-soil-700 transition-colors"
                title="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            )}
            {profileUser.portfolioUrl && (
              <a
                href={profileUser.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-soil-50 hover:bg-soil-100 text-soil-700 transition-colors"
                title="Portfolio"
              >
                <Globe className="w-4 h-4" />
              </a>
            )}
            {isSelf && (
              <Link
                to="/dashboard?tab=profile"
                className="px-3 py-1.5 rounded-lg border border-soil-300 text-soil-800 font-semibold hover:bg-soil-50 text-xs ml-2"
              >
                Edit Privacy Settings
              </Link>
            )}
          </div>

        </div>
      </div>

      {/* Published Innovations Showcase */}
      <div className="space-y-6 mb-12">
        <div className="flex items-center justify-between border-b border-soil-200 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-soil-700" />
            <h2 className="text-xl font-bold text-soil-950 font-display">
              Published Innovations ({authoredProjects.length})
            </h2>
          </div>
        </div>

        {authoredProjects.length === 0 ? (
          <div className="bg-white border border-soil-200 rounded-2xl p-8">
            <LegoEmptyState
              type="no-projects"
              title="No projects yet"
              description={`${profileUser.name} has not published a project on ProjectX yet.`}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {authoredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>

      {/* Team Participation Credit Section */}
      {teamParticipations.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-soil-200 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-soil-700" />
              <h2 className="text-xl font-bold text-soil-950 font-display">
                Team Co-Developer Credits ({teamParticipations.length})
              </h2>
            </div>
            <span className="text-xs text-soil-500">
              Verified member of multi-student research teams
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {teamParticipations.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
