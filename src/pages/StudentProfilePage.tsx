import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Star } from 'lucide-react';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { LegoStateIllustration } from '../components/lego/LegoStateIllustration';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatShortDate } from '../utils/api';

interface StudentProfileView {
  id: number;
  fullName: string;
  collegeName: string;
  department: string;
  avatarUrl: string;
  bio: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  email: string | null;
  mobileNumber: string | null;
  rollNumber: string | null;
  totalLikesReceived: number;
  publishedProjects: Array<{
    id: number;
    title: string;
    shortDescription: string;
    projectType: string;
    likesCount: number;
    publishedAt: string | null;
    categoryName: string;
  }>;
  teamParticipations: Array<{
    id: number;
    title: string;
    shortDescription: string;
    likesCount: number;
    publishedAt: string | null;
    categoryName: string;
    memberRole: string;
  }>;
}

interface StudentProfilePageProps {
  userId: number;
  onNavigate: (path: string) => void;
}

export const StudentProfilePage: React.FC<StudentProfilePageProps> = ({
  userId,
  onNavigate,
}) => {
  const { user, setIntendedRedirect } = useAuth();
  const [profile, setProfile] = useState<StudentProfileView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<{ profile: StudentProfileView }>(
          `/api/users/${userId}/profile`
        );
        if (active) setProfile(res.profile);
      } catch (err: any) {
        if (active) setError(err?.message || 'Student profile not found.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const openProject = (projId: number) => {
    const dest = `/projects/${projId}`;
    if (!user) {
      setIntendedRedirect(dest);
      onNavigate(`/auth?redirect=${encodeURIComponent(dest)}`);
      return;
    }
    onNavigate(dest);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <LegoEngineerLoader
          message="Loading creator profile..."
          submessage="Gathering published innovations and team contributions."
        />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <LegoStateIllustration
          kind="not-found"
          title="Student profile unavailable"
          action={
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold"
            >
              Return Home
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8B6B4F] hover:text-[#5C4033]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Innovations</span>
      </button>

      {/* Profile Header */}
      <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border border-[#E9DDC9] shrink-0"
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#5C4033] text-[#F7F3EB] flex items-center justify-center font-display text-2xl font-bold shrink-0">
              {profile.fullName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-1.5 min-w-0 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#5C4033] break-words">
              {profile.fullName}
            </h1>
            <p className="text-sm text-[#8B6B4F] break-words">
              {[profile.collegeName, profile.department].filter(Boolean).join(' · ') ||
                'Registered Campus Innovator'}
            </p>
            {profile.bio && (
              <p className="text-sm text-[#282522]/85 max-w-xl leading-relaxed pt-1 break-words">
                {profile.bio}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold">
              {profile.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#4A9FC4] hover:underline"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {profile.githubUrl && (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#5C4033] hover:underline"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {profile.portfolioUrl && (
                <a
                  href={profile.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#5C4033] hover:underline"
                >
                  <span>Portfolio</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Summary Metrics & Privacy-filtered Contact */}
        <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0 border-t md:border-t-0 md:border-l border-[#E9DDC9] pt-4 md:pt-0 md:pl-6">
          <div className="flex items-center gap-6 text-sm tabular-nums">
            <div>
              <div className="text-xl font-display font-bold text-[#5C4033]">
                {profile.publishedProjects.length}
              </div>
              <div className="text-xs text-[#8B6B4F]">Published</div>
            </div>
            <div>
              <div className="text-xl font-display font-bold text-[#5C4033]">
                {profile.teamParticipations.length}
              </div>
              <div className="text-xs text-[#8B6B4F]">Team Builds</div>
            </div>
            <div>
              <div className="text-xl font-display font-bold text-[#4A9FC4]">
                {profile.totalLikesReceived}
              </div>
              <div className="text-xs text-[#8B6B4F]">Total Likes</div>
            </div>
          </div>

          <div className="space-y-1 text-xs text-[#8B6B4F] pt-1">
            {profile.rollNumber && (
              <div>
                Roll No: <span className="font-mono text-[#5C4033]">{profile.rollNumber}</span>
              </div>
            )}
            {profile.email && (
              <div>
                Email: <span className="text-[#5C4033]">{profile.email}</span>
              </div>
            )}
            {profile.mobileNumber && (
              <div>
                Mobile: <span className="font-mono text-[#5C4033]">{profile.mobileNumber}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Published Projects */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#5C4033]">
          Published Innovations
        </h2>
        {profile.publishedProjects.length === 0 ? (
          <LegoStateIllustration kind="no-projects" />
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl divide-y divide-[#E9DDC9] px-5">
            {profile.publishedProjects.map((p) => (
              <div key={p.id} className="py-5 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="text-xs text-[#8B6B4F]">
                    <span className="font-semibold text-[#4A9FC4]">{p.categoryName}</span>
                    <span className="mx-2">·</span>
                    <span>{formatShortDate(p.publishedAt)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProject(p.id)}
                    className="font-display text-lg font-bold text-[#5C4033] hover:text-[#4A9FC4] text-left break-words max-w-full"
                  >
                    {p.title}
                  </button>
                  <p className="text-sm text-[#282522]/85 break-words">{p.shortDescription}</p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-xs font-semibold text-[#5C4033] tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 text-[#8B6B4F]" />
                  <span>{p.likesCount}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Team Participation Credit */}
      {profile.teamParticipations.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#5C4033]">
            Team Contributions
          </h2>
          <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl divide-y divide-[#E9DDC9] px-5">
            {profile.teamParticipations.map((p) => (
              <div key={p.id} className="py-5 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="text-xs text-[#8B6B4F]">
                    <span className="font-semibold text-[#4A9FC4]">{p.categoryName}</span>
                    <span className="mx-2">·</span>
                    <span className="capitalize">Role: {p.memberRole}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProject(p.id)}
                    className="font-display text-lg font-bold text-[#5C4033] hover:text-[#4A9FC4] text-left break-words max-w-full"
                  >
                    {p.title}
                  </button>
                  <p className="text-sm text-[#282522]/85 break-words">{p.shortDescription}</p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-xs font-semibold text-[#5C4033] tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 text-[#8B6B4F]" />
                  <span>{p.likesCount}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
