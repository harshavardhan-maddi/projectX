import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { ProjectForm } from '../components/project/ProjectForm';
import { PublishCelebration } from '../components/project/PublishCelebration';
import type { ProjectInput } from '../types';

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

  return <PublishProjectForm />;
};

/** The publish form. Only rendered for signed-in innovators. */
const PublishProjectForm: React.FC = () => {
  const { createProject, categories } = useProjects();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [celebrate, setCelebrate] = useState<{ id: string; title: string } | null>(null);

  const save = (status: 'published' | 'draft') => async (values: ProjectInput) => {
    const created = await createProject({ ...values, status });
    // A published innovation gets its celebration first; a draft goes straight to its page
    if (status === 'published') setCelebrate({ id: created.id, title: created.title });
    else navigate(`/project/${created.id}`);
  };

  if (celebrate) {
    return (
      <PublishCelebration
        title={celebrate.title}
        name={user?.name ?? ''}
        onDone={() => navigate(`/project/${celebrate.id}`, { replace: true })}
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="mb-6 pb-4 border-b border-soil-200">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-soil-500 hover:text-soil-800 mb-1">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-soil-950 font-display">Publish New Innovation</h1>
        <p className="text-xs sm:text-sm text-soil-600">Fields marked * are required.</p>
      </div>

      <ProjectForm
        initial={{
          title: '',
          category: categories[0] ?? '',
          description: '',
          problemStatement: '',
          proposedSolution: '',
          githubUrl: '',
          liveUrl: '',
          tools: [],
          technologies: [],
          isTeamProject: false,
          teamMembers: [],
        }}
        categories={categories}
        submitLabel="Publish"
        onSubmit={save('published')}
        secondary={{ label: 'Save Draft', onClick: save('draft') }}
      />
    </div>
  );
};
