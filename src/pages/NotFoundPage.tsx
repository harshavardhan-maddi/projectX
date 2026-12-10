import React from 'react';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 md:py-24">
      <LegoEmptyState
        type="404"
        title="Page not found"
        description="This page may have been moved or no longer exists."
        actionLabel="Go to projects"
        actionLink="/"
      />
    </div>
  );
};
