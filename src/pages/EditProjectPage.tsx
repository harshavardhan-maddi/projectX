import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';

export const EditProjectPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { getProject, updateProject, deleteProject, categories } = useProjects();

  const project = id ? getProject(id) : undefined;

  useEffect(() => {
    if (!project) return;
    if (user && project.publisherId !== user.id && !isAdmin) {
      alert("Unauthorized: You can only edit your own innovations.");
      navigate(`/project/${project.id}`);
    }
  }, [project, user, isAdmin, navigate]);

  const [title, setTitle] = useState(project?.title ?? '');
  const [shortDescription, setShortDescription] = useState(project?.shortDescription ?? '');
  const [detailedDescription, setDetailedDescription] = useState(project?.detailedDescription ?? '');
  const [category, setCategory] = useState(project?.category ?? '');
  const [problemStatement, setProblemStatement] = useState(project?.problemStatement ?? '');
  const [proposedSolution, setProposedSolution] = useState(project?.proposedSolution ?? '');
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl || '');
  const [liveUrl, setLiveUrl] = useState(project?.liveUrl || '');
  const [installationInstructions, setInstallationInstructions] = useState(project?.installationInstructions || '');

  if (!project) {
    return (
      <div className="max-w-md mx-auto p-12 text-center text-soil-700">
        Project not found.
      </div>
    );
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProject({
        ...project,
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        detailedDescription: detailedDescription.trim(),
        category,
        problemStatement: problemStatement.trim(),
        proposedSolution: proposedSolution.trim(),
        githubUrl: githubUrl.trim() || undefined,
        liveUrl: liveUrl.trim() || undefined,
        installationInstructions: installationInstructions.trim() || undefined,
      });
      alert("Project updated successfully!");
      navigate(`/project/${project.id}`);
    } catch (err: any) {
      alert(err.message || "Failed to update project");
    }
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this project? This cannot be undone.")) {
      try {
        await deleteProject(project.id);
        navigate('/dashboard');
      } catch (err: any) {
        alert(err.message || "Failed to delete project");
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 md:py-12">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-soil-200">
        <div>
          <Link to={`/project/${project.id}`} className="text-xs text-soil-500 hover:text-soil-900 flex items-center gap-1 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Cancel and Return</span>
          </Link>
          <h1 className="text-2xl font-bold text-soil-950 font-display">
            Edit Innovation
          </h1>
        </div>

        <button
          onClick={handleDelete}
          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Project</span>
        </button>
      </div>

      <form onSubmit={handleUpdate} className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 space-y-5 shadow-subtle">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            Project Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 font-medium"
          >
            {categories.map((cat, idx) => (
              <option key={idx} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            Short Description
          </label>
          <textarea
            rows={2}
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none leading-relaxed"
          ></textarea>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            Problem Statement
          </label>
          <textarea
            rows={3}
            required
            value={problemStatement}
            onChange={(e) => setProblemStatement(e.target.value)}
            className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none leading-relaxed"
          ></textarea>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            Proposed Solution
          </label>
          <textarea
            rows={3}
            required
            value={proposedSolution}
            onChange={(e) => setProposedSolution(e.target.value)}
            className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none leading-relaxed"
          ></textarea>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            Detailed Implementation
          </label>
          <textarea
            rows={5}
            value={detailedDescription}
            onChange={(e) => setDetailedDescription(e.target.value)}
            className="w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none leading-relaxed"
          ></textarea>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
              GitHub URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
              Live URL
            </label>
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-soil-100">
          <Link
            to={`/project/${project.id}`}
            className="px-4 py-2 text-xs font-semibold text-soil-700 hover:bg-soil-100 rounded-lg"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-sky-600 text-cream-100 text-xs font-bold hover:bg-sky-700 shadow-sm"
          >
            <Save className="w-3.5 h-3.5 text-sky-300" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};
