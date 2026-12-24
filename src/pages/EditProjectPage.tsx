import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { ProjectForm } from '../components/project/ProjectForm';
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

  if (!project) {
    return (
      <div className="max-w-md mx-auto p-12 text-center text-soil-700">
        Project not found.
      </div>
    );
  }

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

      <ProjectForm
        initial={{
          title: project.title,
          category: project.category,
          description: project.shortDescription,
          problemStatement: project.problemStatement,
          proposedSolution: project.proposedSolution,
          githubUrl: project.githubUrl ?? '',
          liveUrl: project.liveUrl ?? '',
          tools: project.tools ?? [],
          technologies: project.technologies ?? [],
          isTeamProject: project.isTeamProject,
          teamMembers: (project.teamMembers ?? [])
            .filter((m) => !m.isLeader && m.userId)
            .map((m) => ({ id: m.userId!, name: m.name, college: m.college ?? '', department: m.department, avatarUrl: m.avatarUrl })),
        }}
        categories={categories}
        submitLabel="Save Changes"
        onSubmit={async (values) => {
          await updateProject(project.id, values);
          navigate(`/project/${project.id}`);
        }}
        cancel={
          <Link to={`/project/${project.id}`} className="px-4 py-2.5 text-sm font-semibold text-soil-700 hover:bg-soil-100 rounded-lg">
            Cancel
          </Link>
        }
      />
    </div>
  );
};
