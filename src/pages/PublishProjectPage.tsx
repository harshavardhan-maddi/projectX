import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Plus, 
  Trash2, 
  Users, 
  User, 
  Code2, 
  Layers, 
  FileText, 
  Cpu, 
  Link as LinkIcon, 
  ArrowLeft,
  CheckCircle,
  Eye,
  Save,
  Send
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { TeamMember, ProjectCategory, User as UserType } from '../types';

export const PublishProjectPage: React.FC = () => {
  const { user, isAuthenticated, isStudent, setReturnUrl } = useAuth();

  // Come back here after signing in
  useEffect(() => {
    if (!isAuthenticated) setReturnUrl('/publish');
  }, [isAuthenticated, setReturnUrl]);

  // If not logged in, prompt user to login
  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-white border border-soil-200 rounded-2xl shadow-subtle">
          <h2 className="text-xl font-bold text-soil-900 font-display mb-2">Sign in to Publish</h2>
          <p className="text-sm text-soil-600 mb-6">
            Only registered student creators can publish innovations and showcase engineering projects.
          </p>
          <Link
            to="/login?redirect=/publish"
            className="w-full inline-block py-2.5 px-4 bg-sky-600 text-cream-100 rounded-xl font-semibold text-sm hover:bg-sky-700 transition-colors"
          >
            Log In to Your Account
          </Link>
        </div>
      </div>
    );
  }

  if (!isStudent) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-white border border-soil-200 rounded-2xl shadow-subtle">
          <h2 className="text-xl font-bold text-soil-900 font-display mb-2">Innovators only</h2>
          <p className="text-sm text-soil-600 mb-6">
            Innovations are published by registered innovators. Administrator, college and department logins can
            review them but not publish.
          </p>
          <Link
            to="/"
            className="w-full inline-block py-2.5 px-4 bg-sky-600 text-cream-100 rounded-xl font-semibold text-sm hover:bg-sky-700 transition-colors"
          >
            Browse innovations
          </Link>
        </div>
      </div>
    );
  }

  return <PublishProjectForm user={user} />;
};

/** The multi-step publish form. Only rendered for signed-in users. */
const PublishProjectForm: React.FC<{ user: UserType }> = ({ user }) => {
  const { createProject, categories } = useProjects();
  const navigate = useNavigate();

  // Multi-section form state
  const [currentStep, setCurrentStep] = useState(1);

  // Section 1: Basic Details
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>(categories[0] || 'Software');

  // Section 2: Technical Details
  const [techInput, setTechInput] = useState('');
  const [technologies, setTechnologies] = useState<string[]>(['React', 'TypeScript', 'Node.js']);
  const [hardwareInput, setHardwareInput] = useState('');
  const [hardwareComponents, setHardwareComponents] = useState<string[]>([]);
  const [languagesInput, setLanguagesInput] = useState('');
  const [frameworksInput, setFrameworksInput] = useState('');
  const [toolsInput, setToolsInput] = useState('');

  // Section 3: Innovation Details
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [featuresInput, setFeaturesInput] = useState('');
  const [useCasesInput, setUseCasesInput] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [futureImprovements, setFutureImprovements] = useState('');

  // Section 4: How to Use
  const [howItWorks, setHowItWorks] = useState('');
  const [installationInstructions, setInstallationInstructions] = useState('');
  const [setupRequirements, setSetupRequirements] = useState('');
  const [usageStepsInput, setUsageStepsInput] = useState('');

  // Section 5: Resources
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [documentationUrl, setDocumentationUrl] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [screenshotInput, setScreenshotInput] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80'
  ]);

  // Section 6: Team Information
  const [isTeamProject, setIsTeamProject] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    {
      name: user.name,
      rollNumber: user.rollNumber,
      department: user.department,
      email: user.email,
      isLeader: true,
      userId: user.id
    }
  ]);

  // Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);

  // Dynamic Tech tag handlers
  const addTech = () => {
    if (techInput.trim() && !technologies.includes(techInput.trim())) {
      setTechnologies([...technologies, techInput.trim()]);
      setTechInput('');
    }
  };
  const removeTech = (t: string) => {
    setTechnologies(technologies.filter(item => item !== t));
  };

  const addHardware = () => {
    if (hardwareInput.trim() && !hardwareComponents.includes(hardwareInput.trim())) {
      setHardwareComponents([...hardwareComponents, hardwareInput.trim()]);
      setHardwareInput('');
    }
  };
  const removeHardware = (hw: string) => {
    setHardwareComponents(hardwareComponents.filter(item => item !== hw));
  };

  const addScreenshot = () => {
    if (screenshotInput.trim()) {
      setScreenshots([...screenshots, screenshotInput.trim()]);
      setScreenshotInput('');
    }
  };

  // Team Member handlers
  const addTeamMember = () => {
    setTeamMembers([
      ...teamMembers,
      { name: '', rollNumber: '', department: '', email: '', isLeader: false }
    ]);
  };
  const removeTeamMember = (index: number) => {
    if (index === 0 && teamMembers[0].isLeader) {
      alert("The project publisher must remain as team lead or author.");
      return;
    }
    setTeamMembers(teamMembers.filter((_, i) => i !== index));
  };
  const updateTeamMember = (index: number, field: keyof TeamMember, val: string) => {
    const updated = [...teamMembers];
    (updated[index] as any)[field] = val;
    setTeamMembers(updated);
  };

  const handleSave = async (publishStatus: 'published' | 'draft') => {
    if (!title.trim() || !shortDescription.trim() || !problemStatement.trim() || !proposedSolution.trim()) {
      alert("Please fill in the project title, short description, and problem/solution statement before publishing.");
      return;
    }

    let newProject;
    try {
      newProject = await createProject({
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        detailedDescription: detailedDescription.trim() || shortDescription.trim(),
        category,
        technologies,
        programmingLanguages: languagesInput.split(',').map(s => s.trim()).filter(Boolean),
        frameworks: frameworksInput.split(',').map(s => s.trim()).filter(Boolean),
        tools: toolsInput.split(',').map(s => s.trim()).filter(Boolean),
        hardwareComponents,
        problemStatement: problemStatement.trim(),
        proposedSolution: proposedSolution.trim(),
        features: featuresInput.split('\n').map(s => s.trim()).filter(Boolean),
        realWorldUseCases: useCasesInput.split('\n').map(s => s.trim()).filter(Boolean),
        targetAudience: targetAudience.trim() || 'College students and engineering researchers.',
        futureImprovements: futureImprovements.trim(),
        howItWorks: howItWorks.trim() || proposedSolution.trim(),
        installationInstructions: installationInstructions.trim(),
        setupRequirements: setupRequirements.trim(),
        stepByStepUsage: usageStepsInput.split('\n').map(s => s.trim()).filter(Boolean),
        githubUrl: githubUrl.trim() || undefined,
        liveUrl: liveUrl.trim() || undefined,
        documentationUrl: documentationUrl.trim() || undefined,
        demoVideoUrl: demoVideoUrl.trim() || undefined,
        screenshots,
        isTeamProject,
        teamMembers: isTeamProject ? teamMembers : undefined,
        status: publishStatus,
      });
    } catch (err: any) {
      alert(err.message || "Failed to save your project. Please try again.");
      return;
    }

    alert(publishStatus === 'published' ? "Project published." : "Draft saved successfully!");
    navigate(`/project/${newProject.id}`);
  };

  const steps = [
    { num: 1, label: 'Basic Details' },
    { num: 2, label: 'Tech Stack' },
    { num: 3, label: 'Innovation' },
    { num: 4, label: 'How to Use' },
    { num: 5, label: 'Resources' },
    { num: 6, label: 'Team Info' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Header */}
      <div className="mb-6 flex items-center justify-between pb-4 border-b border-soil-200">
        <div>
          <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-soil-500 hover:text-soil-800 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-soil-950 font-display">
            Publish New Innovation
          </h1>
          <p className="text-xs sm:text-sm text-soil-600">
            Showcase your engineering project, hardware build, or hackathon solution to universities across the country.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleSave('draft')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soil-300 text-xs font-semibold text-soil-700 hover:bg-soil-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>
        </div>
      </div>

      {/* Step Progress Indicator */}
      <div className="grid grid-cols-6 gap-1 sm:gap-2 mb-8 bg-white p-2 rounded-xl border border-soil-200 shadow-subtle text-center">
        {steps.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setCurrentStep(s.num)}
            className={`py-2 px-1 rounded-lg text-xs font-semibold transition-all ${
              currentStep === s.num
                ? 'bg-sky-600 text-cream-100 shadow-sm'
                : currentStep > s.num
                ? 'bg-sky-50 text-sky-800'
                : 'text-soil-500 hover:bg-soil-50'
            }`}
          >
            <span className="block text-[10px] opacity-75">Step {s.num}</span>
            <span className="truncate block">{s.label}</span>
          </button>
        ))}
      </div>

      {/* Main Multi-section Form */}
      <form onSubmit={(e) => { e.preventDefault(); handleSave('published'); }} className="space-y-6">
        
        {/* STEP 1: BASIC DETAILS */}
        {currentStep === 1 && (
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5 animate-in fade-in">
            <h2 className="text-lg font-bold text-soil-900 font-display border-b border-soil-100 pb-2">
              Section 1: Basic Project Details
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Project Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. AeroPulse: Low-Cost Environmental Monitoring Drone"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Project Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 font-medium"
              >
                {categories.map((cat, idx) => (
                  <option key={idx} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Short Description (Elevator Pitch) *
              </label>
              <textarea
                rows={2}
                required
                placeholder="A crisp 1-2 sentence overview shown in the campus discovery catalog..."
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Detailed Implementation Overview
              </label>
              <textarea
                rows={5}
                placeholder="In-depth explanation of system design, architecture choices, hardware/software interaction..."
                value={detailedDescription}
                onChange={(e) => setDetailedDescription(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none leading-relaxed"
              ></textarea>
            </div>
          </div>
        )}

        {/* STEP 2: TECHNICAL DETAILS */}
        {currentStep === 2 && (
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5 animate-in fade-in">
            <h2 className="text-lg font-bold text-soil-900 font-display border-b border-soil-100 pb-2">
              Section 2: Technical Specifications & Stack
            </h2>

            {/* Dynamic Technologies Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Technology Stack Tags (Press Add) *
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="e.g. Python, ROS 2, ESP32, Docker, Next.js"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTech(); } }}
                  className="flex-1 text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2 text-soil-900"
                />
                <button
                  type="button"
                  onClick={addTech}
                  className="px-4 py-2 bg-sky-600 text-cream-100 rounded-lg text-xs font-bold hover:bg-sky-700"
                >
                  Add Tag
                </button>
              </div>

              {/* Tag Chips */}
              <div className="flex flex-wrap gap-2">
                {technologies.map((t, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-soil-100 text-soil-800 rounded-md text-xs font-mono font-medium"
                  >
                    {t}
                    <button type="button" onClick={() => removeTech(t)} className="text-soil-500 hover:text-red-600">×</button>
                  </span>
                ))}
              </div>
            </div>

            {/* Hardware Components Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Hardware Components (Microcontrollers, Sensors, Motors)
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="e.g. STM32F401, Sensirion SPS30, Pixhawk 6C"
                  value={hardwareInput}
                  onChange={(e) => setHardwareInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHardware(); } }}
                  className="flex-1 text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2 text-soil-900"
                />
                <button
                  type="button"
                  onClick={addHardware}
                  className="px-4 py-2 bg-sky-600 text-cream-100 rounded-lg text-xs font-bold hover:bg-sky-700"
                >
                  Add Hardware
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {hardwareComponents.map((hw, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-md text-xs font-mono font-medium"
                  >
                    {hw}
                    <button type="button" onClick={() => removeHardware(hw)} className="text-amber-600 hover:text-red-600">×</button>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Programming Languages
                </label>
                <input
                  type="text"
                  placeholder="C++, Python, TypeScript"
                  value={languagesInput}
                  onChange={(e) => setLanguagesInput(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Frameworks & Libraries
                </label>
                <input
                  type="text"
                  placeholder="OpenCV, ROS 2, PyTorch, React"
                  value={frameworksInput}
                  onChange={(e) => setFrameworksInput(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: INNOVATION DETAILS */}
        {currentStep === 3 && (
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5 animate-in fade-in">
            <h2 className="text-lg font-bold text-soil-900 font-display border-b border-soil-100 pb-2">
              Section 3: Innovation Architecture & Impact
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Problem Statement *
              </label>
              <textarea
                rows={3}
                required
                placeholder="What real engineering bottleneck, industrial inefficiency, or social challenge does this project solve?"
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Proposed Solution & Engineering Novelty *
              </label>
              <textarea
                rows={3}
                required
                placeholder="How does your innovation address this problem better or more affordably than existing approaches?"
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Main Features (One per line)
              </label>
              <textarea
                rows={3}
                placeholder="Autonomous waypoint navigation&#10;Sub-cycle solid-state switching&#10;Zero-knowledge peer cryptography"
                value={featuresInput}
                onChange={(e) => setFeaturesInput(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none font-mono text-xs leading-relaxed"
              ></textarea>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Target Audience
                </label>
                <input
                  type="text"
                  placeholder="e.g. University labs, hospitals, solar microgrids"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Future Roadmap / Improvements
                </label>
                <input
                  type="text"
                  placeholder="e.g. Integrating Edge AI on Jetson Orin Nano"
                  value={futureImprovements}
                  onChange={(e) => setFutureImprovements(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: HOW TO USE */}
        {currentStep === 4 && (
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5 animate-in fade-in">
            <h2 className="text-lg font-bold text-soil-900 font-display border-b border-soil-100 pb-2">
              Section 4: Usage & Setup Guide
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                How It Works (System Operation)
              </label>
              <textarea
                rows={3}
                placeholder="Describe how the end-user or evaluation team triggers and operates the system..."
                value={howItWorks}
                onChange={(e) => setHowItWorks(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Installation Instructions (Commands / Flashing)
              </label>
              <textarea
                rows={3}
                placeholder="git clone https://...&#10;cd firmware && pio run --target upload"
                value={installationInstructions}
                onChange={(e) => setInstallationInstructions(e.target.value)}
                className="w-full text-xs bg-[#171717] text-[#D4D4D4] font-mono rounded-lg p-3 resize-none leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Step-by-Step Usage Steps (One per line)
              </label>
              <textarea
                rows={3}
                placeholder="Power on transmitter receiver&#10;Launch ground station dashboard&#10;Arm system and monitor telemetry"
                value={usageStepsInput}
                onChange={(e) => setUsageStepsInput(e.target.value)}
                className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none"
              ></textarea>
            </div>
          </div>
        )}

        {/* STEP 5: RESOURCES */}
        {currentStep === 5 && (
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-5 animate-in fade-in">
            <h2 className="text-lg font-bold text-soil-900 font-display border-b border-soil-100 pb-2">
              Section 5: Project Resources & URLs
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  placeholder="https://github.com/your-username/project-repo"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Live Deployed URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://my-innovation-demo.vercel.app"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Documentation URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://docs.my-project.org"
                  value={documentationUrl}
                  onChange={(e) => setDocumentationUrl(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                  Demo Video Link (YouTube / Vimeo)
                </label>
                <input
                  type="url"
                  placeholder="https://youtube.com/watch?v=..."
                  value={demoVideoUrl}
                  onChange={(e) => setDemoVideoUrl(e.target.value)}
                  className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Screenshots / Hardware Image URL
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={screenshotInput}
                  onChange={(e) => setScreenshotInput(e.target.value)}
                  className="flex-1 text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2 text-soil-900"
                />
                <button
                  type="button"
                  onClick={addScreenshot}
                  className="px-4 py-2 bg-sky-600 text-cream-100 rounded-lg text-xs font-bold hover:bg-sky-700"
                >
                  Add Image
                </button>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-2">
                {screenshots.map((s, idx) => (
                  <div key={idx} className="relative w-24 h-16 rounded-lg overflow-hidden border border-soil-200 shrink-0">
                    <img src={s} alt="thumb" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setScreenshots(screenshots.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: TEAM INFORMATION */}
        {currentStep === 6 && (
          <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle space-y-6 animate-in fade-in">
            <h2 className="text-lg font-bold text-soil-900 font-display border-b border-soil-100 pb-2">
              Section 6: Development Team Details
            </h2>

            {/* Individual vs Team Radio Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-2">
                Is this an individual project or team project?
              </label>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <button
                  type="button"
                  onClick={() => setIsTeamProject(false)}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                    !isTeamProject
                      ? 'border-sky-600 bg-soil-50 text-soil-900 font-bold'
                      : 'border-soil-200 text-soil-600 hover:bg-soil-50'
                  }`}
                >
                  <User className="w-4 h-4 text-soil-700" />
                  <span className="text-xs">Individual Project</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsTeamProject(true)}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                    isTeamProject
                      ? 'border-sky-600 bg-soil-50 text-soil-900 font-bold'
                      : 'border-soil-200 text-soil-600 hover:bg-soil-50'
                  }`}
                >
                  <Users className="w-4 h-4 text-soil-700" />
                  <span className="text-xs">Team Project</span>
                </button>
              </div>
            </div>

            {/* Team Members List */}
            {isTeamProject && (
              <div className="space-y-4 pt-4 border-t border-soil-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-soil-700">
                    Team Members ({teamMembers.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addTeamMember}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-soil-800 bg-soil-100 hover:bg-soil-200 px-3 py-1.5 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Member</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {teamMembers.map((member, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-soil-200 bg-[#FAFAFA] relative">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-soil-800">
                          {idx === 0 ? 'Team Lead (Publisher)' : `Team Member #${idx + 1}`}
                        </span>
                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => removeTeamMember(idx)}
                            className="text-red-600 hover:text-red-800 text-xs flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                        <input
                          type="text"
                          placeholder="Full Name *"
                          value={member.name}
                          onChange={(e) => updateTeamMember(idx, 'name', e.target.value)}
                          className="bg-white border border-soil-200 rounded p-2 text-soil-900"
                        />
                        <input
                          type="text"
                          placeholder="Roll Number *"
                          value={member.rollNumber}
                          onChange={(e) => updateTeamMember(idx, 'rollNumber', e.target.value)}
                          className="bg-white border border-soil-200 rounded p-2 text-soil-900 font-mono"
                        />
                        <input
                          type="text"
                          placeholder="Department *"
                          value={member.department}
                          onChange={(e) => updateTeamMember(idx, 'department', e.target.value)}
                          className="bg-white border border-soil-200 rounded p-2 text-soil-900"
                        />
                        <input
                          type="email"
                          placeholder="College Email (Optional)"
                          value={member.email || ''}
                          onChange={(e) => updateTeamMember(idx, 'email', e.target.value)}
                          className="bg-white border border-soil-200 rounded p-2 text-soil-900"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step Navigation Bar */}
        <div className="flex items-center justify-between pt-4">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-5 py-2.5 rounded-xl border border-soil-300 text-xs font-semibold text-soil-700 hover:bg-soil-100"
            >
              ← Previous Section
            </button>
          ) : <div />}

          <div className="flex items-center gap-3">
            {currentStep < 6 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep + 1)}
                className="px-6 py-2.5 rounded-xl bg-sky-600 text-cream-100 text-xs font-bold hover:bg-sky-700 shadow-sm"
              >
                Next Section →
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-sky-500 text-white text-sm font-bold hover:bg-sky-700 shadow-md transition-all active:translate-y-0.5"
              >
                <Send className="w-4 h-4 text-soil-900" />
                <span>Publish Innovation to ProjectX</span>
              </button>
            )}
          </div>
        </div>

      </form>

    </div>
  );
};
