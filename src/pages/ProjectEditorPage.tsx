import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, Plus, Trash2, Upload } from 'lucide-react';
import { ComicPublishSuccess } from '../components/lego/ComicPublishSuccess';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { useAuth } from '../context/AuthContext';
import { ProjectCategory, ProjectDetail, TeamMember } from '../types';
import { apiRequest, compressImageToDataUrl } from '../utils/api';
import { PublishWizardStep, validatePublishStep } from '../utils/validation';

interface ProjectEditorPageProps {
  editProjectId?: number | null;
  onNavigate: (path: string) => void;
}

export const ProjectEditorPage: React.FC<ProjectEditorPageProps> = ({
  editProjectId,
  onNavigate,
}) => {
  const { user, loading: authLoading, setIntendedRedirect } = useAuth();

  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [currentStep, setCurrentStep] = useState<PublishWizardStep>(1);
  const [previewMode, setPreviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedResult, setConfirmedResult] = useState<{ id: number; status: string; title: string } | null>(null);

  // Section 1: Basic Details
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');

  // Section 2: Technical Details
  const [techInput, setTechInput] = useState('');
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [programmingLanguages, setProgrammingLanguages] = useState('');
  const [frameworks, setFrameworks] = useState('');
  const [libraries, setLibraries] = useState('');
  const [tools, setTools] = useState('');
  const [hardwareComponents, setHardwareComponents] = useState('');
  const [softwareRequirements, setSoftwareRequirements] = useState('');

  // Section 3: Innovation Details
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [mainFeatures, setMainFeatures] = useState('');
  const [realWorldUseCases, setRealWorldUseCases] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [futureImprovements, setFutureImprovements] = useState('');

  // Section 4: How to Use
  const [howItWorks, setHowItWorks] = useState('');
  const [installationInstructions, setInstallationInstructions] = useState('');
  const [setupRequirements, setSetupRequirements] = useState('');
  const [usageSteps, setUsageSteps] = useState('');

  // Section 5: Resources
  const [githubUrl, setGithubUrl] = useState('');
  const [deployedUrl, setDeployedUrl] = useState('');
  const [documentationUrl, setDocumentationUrl] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([]);

  // Section 6: Team Information
  const [projectType, setProjectType] = useState<'individual' | 'team'>('individual');
  const [teamMemberCount, setTeamMemberCount] = useState(2);
  const [teamLeaderName, setTeamLeaderName] = useState('');
  const [teamLeaderRollNumber, setTeamLeaderRollNumber] = useState('');
  const [teamLeaderDepartment, setTeamLeaderDepartment] = useState('');
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { name: '', rollNumber: '', department: '', email: '', role: 'member' },
  ]);

  useEffect(() => {
    if (!authLoading && !user) {
      const target = editProjectId ? `/publish?edit=${editProjectId}` : '/publish';
      setIntendedRedirect(target);
      onNavigate(`/auth?redirect=${encodeURIComponent(target)}`);
    }
  }, [authLoading, user, editProjectId, setIntendedRedirect, onNavigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setLoadingInit(true);
      try {
        const catRes = await apiRequest<{ categories: ProjectCategory[] }>('/api/categories');
        if (!active) return;
        setCategories(catRes.categories);
        if (!editProjectId && catRes.categories.length) {
          setCategoryId(catRes.categories[0].id);
        }

        if (editProjectId) {
          const pRes = await apiRequest<{ project: ProjectDetail }>(`/api/projects/${editProjectId}`);
          if (!active) return;
          const p = pRes.project;
          setTitle(p.title);
          setShortDescription(p.shortDescription);
          setDetailedDescription(p.detailedDescription);
          setCategoryId(p.categoryId);
          setTechnologies(p.technologies || []);
          setProgrammingLanguages(p.programmingLanguages);
          setFrameworks(p.frameworks);
          setLibraries(p.libraries);
          setTools(p.tools);
          setHardwareComponents(p.hardwareComponents);
          setSoftwareRequirements(p.softwareRequirements);
          setProblemStatement(p.problemStatement);
          setProposedSolution(p.proposedSolution);
          setMainFeatures(p.mainFeatures);
          setRealWorldUseCases(p.realWorldUseCases);
          setTargetAudience(p.targetAudience);
          setFutureImprovements(p.futureImprovements);
          setHowItWorks(p.howItWorks);
          setInstallationInstructions(p.installationInstructions);
          setSetupRequirements(p.setupRequirements);
          setUsageSteps(p.usageSteps);
          setGithubUrl(p.githubUrl);
          setDeployedUrl(p.deployedUrl);
          setDocumentationUrl(p.documentationUrl);
          setDemoVideoUrl(p.demoVideoUrl);
          setScreenshots(p.screenshots || []);
          setProjectType(p.projectType);
          setTeamMemberCount(p.teamMemberCount || 2);
          setTeamLeaderName(p.teamLeaderName);
          setTeamLeaderRollNumber(p.teamLeaderRollNumber);
          setTeamLeaderDepartment(p.teamLeaderDepartment);
          if (p.teamMembers && p.teamMembers.length) {
            const nonLeaderMembers = p.teamMembers.filter((m) => m.role !== 'leader');
            if (nonLeaderMembers.length > 0) {
              setTeamMembers(nonLeaderMembers);
            }
          }
        } else {
          setTeamLeaderName(user.profile.fullName);
          setTeamLeaderRollNumber(user.profile.rollNumber || '');
          setTeamLeaderDepartment(user.profile.department || '');
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to load project editor.');
      } finally {
        if (active) setLoadingInit(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, editProjectId]);

  const addTechnology = () => {
    const val = techInput.trim();
    if (!val) return;
    if (!technologies.some((t) => t.toLowerCase() === val.toLowerCase())) {
      setTechnologies((prev) => [...prev, val]);
    }
    setTechInput('');
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    setError('');
    try {
      const compressed = await compressImageToDataUrl(files[0], 1024, 0.8);
      setScreenshots((prev) => [...prev, compressed].slice(0, 4));
    } catch (err: any) {
      setError(err?.message || 'Unable to process image.');
    }
    e.target.value = '';
  };

  const getWizardValidationPayload = () => ({
    title,
    shortDescription,
    categoryId,
    githubUrl,
    deployedUrl,
    documentationUrl,
    demoVideoUrl,
    projectType,
    teamLeaderName,
  });

  const handleNextStep = () => {
    setError('');
    const err = validatePublishStep(currentStep, getWizardValidationPayload());
    if (err) {
      setError(err);
      return;
    }
    if (currentStep < 6) {
      setCurrentStep((prev) => (prev + 1) as PublishWizardStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    setError('');
    const payloadToCheck = getWizardValidationPayload();
    const step1Err = validatePublishStep(1, payloadToCheck);
    if (step1Err) {
      setCurrentStep(1);
      setError(step1Err);
      return;
    }
    const step5Err = validatePublishStep(5, payloadToCheck);
    if (step5Err) {
      setCurrentStep(5);
      setError(step5Err);
      return;
    }
    if (targetStatus === 'published') {
      const step6Err = validatePublishStep(6, payloadToCheck);
      if (step6Err) {
        setCurrentStep(6);
        setError(step6Err);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        shortDescription,
        detailedDescription,
        categoryId,
        status: targetStatus,
        technologies,
        programmingLanguages,
        frameworks,
        libraries,
        tools,
        hardwareComponents,
        softwareRequirements,
        problemStatement,
        proposedSolution,
        mainFeatures,
        realWorldUseCases,
        targetAudience,
        futureImprovements,
        howItWorks,
        installationInstructions,
        setupRequirements,
        usageSteps,
        githubUrl,
        deployedUrl,
        documentationUrl,
        demoVideoUrl,
        screenshots,
        projectType,
        teamMemberCount: projectType === 'team' ? teamMemberCount : 1,
        teamLeaderName,
        teamLeaderRollNumber,
        teamLeaderDepartment,
        teamMembers:
          projectType === 'team'
            ? [
                ...(teamLeaderName.trim()
                  ? [
                      {
                        name: teamLeaderName,
                        rollNumber: teamLeaderRollNumber,
                        department: teamLeaderDepartment,
                        email: user?.email || '',
                        role: 'leader',
                      },
                    ]
                  : []),
                ...teamMembers.filter((m) => m.name.trim().length > 0),
              ]
            : [],
      };

      const res = editProjectId
        ? await apiRequest<{ project: { id: number; status: string; title: string } }>(
            `/api/projects/${editProjectId}`,
            { method: 'PUT', body: JSON.stringify(payload) }
          )
        : await apiRequest<{ project: { id: number; status: string; title: string } }>(
            '/api/projects',
            { method: 'POST', body: JSON.stringify(payload) }
          );

      setConfirmedResult(res.project);
    } catch (err: any) {
      setError(err?.message || 'Unable to save project.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loadingInit) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <LegoEngineerLoader
          message="Preparing innovation studio..."
          submessage="Loading categories and project templates."
        />
      </div>
    );
  }

  if (confirmedResult) {
    if (confirmedResult.status === 'published') {
      return (
        <ComicPublishSuccess
          title={confirmedResult.title}
          projectId={confirmedResult.id}
          onViewProject={() => onNavigate(`/projects/${confirmedResult.id}`)}
          onGoDashboard={() => onNavigate('/dashboard')}
        />
      );
    }

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#4A9FC4] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#5C4033]">
            Draft Saved Successfully
          </h1>
          <p className="text-sm text-[#8B6B4F]">
            &ldquo;{confirmedResult.title}&rdquo; has been saved as a draft on Simply Campus.
          </p>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard?tab=drafts')}
              className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329]"
            >
              Go to Drafts
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="px-5 py-2.5 rounded-lg border border-[#E9DDC9] text-[#5C4033] text-sm font-semibold hover:border-[#4A9FC4]"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm text-[#282522] focus:outline-none focus:border-[#4A9FC4] focus:bg-[#FFFFFF]';

  const selectedCatName =
    categories.find((c) => c.id === Number(categoryId))?.name || 'Category';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E9DDC9] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#5C4033]">
            {editProjectId ? 'Edit Innovation' : 'Publish Innovation'}
          </h1>
          <p className="text-sm text-[#8B6B4F] mt-1">
            Complete each step to publish your campus innovation clearly for peers and mentors.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreviewMode((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-xs font-semibold text-[#5C4033] hover:border-[#4A9FC4] self-start whitespace-nowrap"
        >
          <Eye className="w-4 h-4 text-[#4A9FC4]" />
          <span>{previewMode ? 'Back to Editor' : 'Preview Listing'}</span>
        </button>
      </div>

      {submitting && (
        <LegoEngineerLoader
          variant="inline"
          message={editProjectId ? 'Updating your innovation...' : 'Publishing your innovation...'}
          submessage="Saving documentation, stack specs, and media assets."
        />
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-[#5C4033]/5 border border-[#5C4033]/30 text-sm text-[#5C4033] font-medium"
        >
          {error}
        </div>
      )}

      {previewMode ? (
        <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="text-xs text-[#8B6B4F] flex items-center gap-2">
            <span className="font-semibold text-[#4A9FC4]">{selectedCatName}</span>
            <span>·</span>
            <span>{projectType === 'team' ? `Team (${teamMemberCount})` : 'Individual'}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#5C4033]">
            {title || 'Untitled Innovation'}
          </h2>
          <p className="text-base text-[#282522]/85">
            {shortDescription || 'Short summary will appear here.'}
          </p>
          {technologies.length > 0 && (
            <p className="font-mono text-xs text-[#8B6B4F]">{technologies.join(' / ')}</p>
          )}
          {detailedDescription && (
            <div className="pt-4 border-t border-[#E9DDC9] text-sm text-[#282522] whitespace-pre-line">
              {detailedDescription}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Section 1: Basic Details */}
          {currentStep === 1 && (
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                01. Basic Details
              </h2>
              <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums">Step 1 of 6</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 min-w-0">
                <label htmlFor="pe-title" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Project Title *
                </label>
                <input
                  id="pe-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., LoRaWAN Campus Soil Moisture Mesh"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-cat" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Category *
                </label>
                <select
                  id="pe-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className={inputClass}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="pe-short" className="block text-xs font-semibold text-[#5C4033] mb-1">
                Short Description * (shown on discovery feed)
              </label>
              <textarea
                id="pe-short"
                rows={2}
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Concise 1-2 sentence summary of what your project builds and solves..."
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pe-detailed" className="block text-xs font-semibold text-[#5C4033] mb-1">
                Detailed Description
              </label>
              <textarea
                id="pe-detailed"
                rows={4}
                value={detailedDescription}
                onChange={(e) => setDetailedDescription(e.target.value)}
                placeholder="Architecture, design decisions, and measurable engineering outcomes..."
                className={inputClass}
              />
            </div>
          </section>
          )}

          {/* Section 2: Technical Details */}
          {currentStep === 2 && (
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                02. Technical Stack
              </h2>
              <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums">Step 2 of 6</span>
            </div>
            <div>
              <label htmlFor="pe-tech-input" className="block text-xs font-semibold text-[#5C4033] mb-1">
                Add Technologies Dynamically
              </label>
              <div className="flex gap-2 min-w-0">
                <input
                  id="pe-tech-input"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTechnology();
                    }
                  }}
                  placeholder="Type Python, ESP32, React, KiCad... and click Add"
                  className={`${inputClass} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  onClick={addTechnology}
                  className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Add Tech
                </button>
              </div>
              {technologies.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {technologies.map((tech) => (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => setTechnologies((prev) => prev.filter((t) => t !== tech))}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F7F3EB] border border-[#E9DDC9] text-xs font-mono text-[#5C4033] hover:border-[#5C4033]"
                    >
                      <span>{tech}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pe-lang" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Programming Languages
                </label>
                <input
                  id="pe-lang"
                  value={programmingLanguages}
                  onChange={(e) => setProgrammingLanguages(e.target.value)}
                  placeholder="C++, Python, TypeScript"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-fw" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Frameworks
                </label>
                <input
                  id="pe-fw"
                  value={frameworks}
                  onChange={(e) => setFrameworks(e.target.value)}
                  placeholder="FastAPI, React, ROS 2"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-lib" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Libraries
                </label>
                <input
                  id="pe-lib"
                  value={libraries}
                  onChange={(e) => setLibraries(e.target.value)}
                  placeholder="OpenCV, Drizzle ORM"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-tools" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Tools
                </label>
                <input
                  id="pe-tools"
                  value={tools}
                  onChange={(e) => setTools(e.target.value)}
                  placeholder="KiCad, Docker, SolidWorks"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-hw" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Hardware Components
                </label>
                <input
                  id="pe-hw"
                  value={hardwareComponents}
                  onChange={(e) => setHardwareComponents(e.target.value)}
                  placeholder="ESP32-S3, DHT22, Solar Panel"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-sw" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Software Requirements
                </label>
                <input
                  id="pe-sw"
                  value={softwareRequirements}
                  onChange={(e) => setSoftwareRequirements(e.target.value)}
                  placeholder="Node.js 20, PostgreSQL 16"
                  className={inputClass}
                />
              </div>
            </div>
          </section>
          )}

          {/* Section 3: Innovation Details */}
          {currentStep === 3 && (
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                03. Innovation Context
              </h2>
              <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums">Step 3 of 6</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pe-prob" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Problem Statement
                </label>
                <textarea
                  id="pe-prob"
                  rows={3}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-sol" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Proposed Solution
                </label>
                <textarea
                  id="pe-sol"
                  rows={3}
                  value={proposedSolution}
                  onChange={(e) => setProposedSolution(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-feat" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Main Features
                </label>
                <textarea
                  id="pe-feat"
                  rows={3}
                  value={mainFeatures}
                  onChange={(e) => setMainFeatures(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-use" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Real-World Use Cases
                </label>
                <textarea
                  id="pe-use"
                  rows={3}
                  value={realWorldUseCases}
                  onChange={(e) => setRealWorldUseCases(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-aud" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Target Audience
                </label>
                <input
                  id="pe-aud"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-fut" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Future Improvements
                </label>
                <input
                  id="pe-fut"
                  value={futureImprovements}
                  onChange={(e) => setFutureImprovements(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>
          )}

          {/* Section 4: How to Use */}
          {currentStep === 4 && (
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                04. How to Use &amp; Setup
              </h2>
              <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums">Step 4 of 6</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pe-how" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  How the Project Works
                </label>
                <textarea
                  id="pe-how"
                  rows={3}
                  value={howItWorks}
                  onChange={(e) => setHowItWorks(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-setup" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Setup Requirements
                </label>
                <textarea
                  id="pe-setup"
                  rows={3}
                  value={setupRequirements}
                  onChange={(e) => setSetupRequirements(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-install" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Installation Instructions
                </label>
                <textarea
                  id="pe-install"
                  rows={3}
                  value={installationInstructions}
                  onChange={(e) => setInstallationInstructions(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-steps" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Step-by-Step Usage Instructions
                </label>
                <textarea
                  id="pe-steps"
                  rows={3}
                  value={usageSteps}
                  onChange={(e) => setUsageSteps(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>
          )}

          {/* Section 5: Resources */}
          {currentStep === 5 && (
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                05. Resources &amp; Visuals
              </h2>
              <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums">Step 5 of 6</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pe-gh" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  GitHub Repository URL
                </label>
                <input
                  id="pe-gh"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-dep" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Live Deployed URL (Optional)
                </label>
                <input
                  id="pe-dep"
                  type="url"
                  value={deployedUrl}
                  onChange={(e) => setDeployedUrl(e.target.value)}
                  placeholder="https://your-demo.vercel.app"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-doc" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Documentation URL (Optional)
                </label>
                <input
                  id="pe-doc"
                  type="url"
                  value={documentationUrl}
                  onChange={(e) => setDocumentationUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pe-vid" className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Demonstration Video URL (Optional)
                </label>
                <input
                  id="pe-vid"
                  type="url"
                  value={demoVideoUrl}
                  onChange={(e) => setDemoVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#5C4033] mb-2">
                Project Screenshots (Up to 4 images)
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {screenshots.map((src, idx) => (
                  <div key={idx} className="relative w-24 h-20 rounded-lg overflow-hidden border border-[#E9DDC9]">
                    <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 w-5 h-5 rounded bg-[#5C4033] text-white text-xs flex items-center justify-center"
                      aria-label="Remove screenshot"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {screenshots.length < 4 && (
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-dashed border-[#8B6B4F] text-xs font-semibold text-[#5C4033] hover:bg-[#F7F3EB]">
                    <Upload className="w-4 h-4 text-[#4A9FC4]" />
                    <span>Upload Screenshot</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleScreenshotUpload}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>
          </section>
          )}

          {/* Section 6: Team Information */}
          {currentStep === 6 && (
          <section className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                06. Team Information
              </h2>
              <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums">Step 6 of 6</span>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#5C4033] mb-2">
                Is this an individual project or a team project?
              </span>
              <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] gap-1 max-w-full">
                <button
                  type="button"
                  onClick={() => setProjectType('individual')}
                  className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    projectType === 'individual'
                      ? 'bg-[#5C4033] text-[#F7F3EB]'
                      : 'text-[#8B6B4F]'
                  }`}
                >
                  Individual Project
                </button>
                <button
                  type="button"
                  onClick={() => setProjectType('team')}
                  className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    projectType === 'team' ? 'bg-[#5C4033] text-[#F7F3EB]' : 'text-[#8B6B4F]'
                  }`}
                >
                  Team Project
                </button>
              </div>
            </div>

            {projectType === 'team' && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="tm-count" className="block text-xs font-semibold text-[#5C4033] mb-1">
                      Team Size
                    </label>
                    <input
                      id="tm-count"
                      type="number"
                      min={2}
                      max={20}
                      value={teamMemberCount}
                      onChange={(e) => setTeamMemberCount(Math.max(2, Number(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="tm-lname" className="block text-xs font-semibold text-[#5C4033] mb-1">
                      Team Leader Name
                    </label>
                    <input
                      id="tm-lname"
                      value={teamLeaderName}
                      onChange={(e) => setTeamLeaderName(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="tm-lroll" className="block text-xs font-semibold text-[#5C4033] mb-1">
                      Leader Roll Number
                    </label>
                    <input
                      id="tm-lroll"
                      value={teamLeaderRollNumber}
                      onChange={(e) => setTeamLeaderRollNumber(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="tm-ldept" className="block text-xs font-semibold text-[#5C4033] mb-1">
                      Leader Department
                    </label>
                    <input
                      id="tm-ldept"
                      value={teamLeaderDepartment}
                      onChange={(e) => setTeamLeaderDepartment(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5C4033]">Team Members</span>
                    <button
                      type="button"
                      onClick={() =>
                        setTeamMembers((prev) => [
                          ...prev,
                          { name: '', rollNumber: '', department: '', email: '', role: 'member' },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A9FC4] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Member</span>
                    </button>
                  </div>

                  {teamMembers.map((m, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#F7F3EB] p-3 rounded-lg border border-[#E9DDC9]"
                    >
                      <input
                        placeholder="Member Name"
                        value={m.name}
                        onChange={(e) =>
                          setTeamMembers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        className="sm:col-span-3 px-2.5 py-2 rounded bg-[#FFFFFF] border border-[#E9DDC9] text-xs"
                      />
                      <input
                        placeholder="Roll Number"
                        value={m.rollNumber}
                        onChange={(e) =>
                          setTeamMembers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, rollNumber: e.target.value } : item
                            )
                          )
                        }
                        className="sm:col-span-2 px-2.5 py-2 rounded bg-[#FFFFFF] border border-[#E9DDC9] text-xs"
                      />
                      <input
                        placeholder="Department"
                        value={m.department}
                        onChange={(e) =>
                          setTeamMembers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, department: e.target.value } : item
                            )
                          )
                        }
                        className="sm:col-span-3 px-2.5 py-2 rounded bg-[#FFFFFF] border border-[#E9DDC9] text-xs"
                      />
                      <input
                        placeholder="Email (optional)"
                        value={m.email}
                        onChange={(e) =>
                          setTeamMembers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, email: e.target.value } : item
                            )
                          )
                        }
                        className="sm:col-span-3 px-2.5 py-2 rounded bg-[#FFFFFF] border border-[#E9DDC9] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setTeamMembers((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 flex items-center justify-center p-2 text-[#8B6B4F] hover:text-[#5C4033]"
                        aria-label="Remove team member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
          )}
        </div>
      )}

      {/* Step-by-Step Publishing Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E9DDC9]">
        <div className="flex flex-wrap items-center gap-2.5">
          {!previewMode && currentStep > 1 && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setError('');
                setCurrentStep((s) => Math.max(1, s - 1) as PublishWizardStep);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-xs sm:text-sm font-semibold text-[#5C4033] hover:border-[#4A9FC4] whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="px-4 py-2.5 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-xs sm:text-sm font-semibold text-[#8B6B4F] hover:text-[#5C4033] whitespace-nowrap"
          >
            Cancel
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave('draft')}
            className="px-4 sm:px-5 py-2.5 rounded-lg border border-[#5C4033] bg-[#FFFFFF] text-xs sm:text-sm font-semibold text-[#5C4033] hover:bg-[#F7F3EB] disabled:opacity-60 whitespace-nowrap"
          >
            Save as Draft
          </button>

          {!previewMode && currentStep < 6 ? (
            <button
              key="publish-next-step"
              type="button"
              disabled={submitting}
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs sm:text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60 whitespace-nowrap"
            >
              <span>Next Step</span>
              <ArrowRight className="w-4 h-4 text-[#87CEEB]" />
            </button>
          ) : (
            <button
              key="publish-submit-btn"
              type="button"
              disabled={submitting}
              onClick={() => handleSave('published')}
              className="px-5 sm:px-6 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs sm:text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60 whitespace-nowrap"
            >
              {submitting
                ? 'Saving...'
                : editProjectId
                ? 'Update & Publish'
                : 'Publish Innovation'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
