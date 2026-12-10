import React from 'react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-soil-800">
      <div>
        <h1 className="text-3xl font-extrabold text-soil-950 font-display">
          Terms and Conditions
        </h1>
        <p className="text-xs text-soil-500 mt-1">
          ProjectX • Inter-University Innovation Exchange Guidelines
        </p>
      </div>

      <div className="bg-white border border-soil-200 rounded-3xl p-8 shadow-subtle space-y-6 text-sm leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            1. Intellectual Property & Attribution
          </h2>
          <p>
            Students retain full intellectual property rights over their submitted innovations, circuit designs, source code, and CAD models. By publishing on ProjectX, creators grant the platform a non-exclusive license to index and showcase their projects for discovery and educational exhibition.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            2. Academic Integrity & Anti-Plagiarism
          </h2>
          <p>
            Plagiarism, unauthorized commercial code cloning without open-source attribution, and fabricated sensor statistics are strictly prohibited. Projects flagged by peers or administrators with substantiated proof of code theft will be suspended immediately.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            3. Project Ownership and Modification Rights
          </h2>
          <p>
            Only the original verified publisher or an authorized platform administrator has permission to edit, update, or remove a published innovation. No user can alter or delete another scholar's project.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            4. Appreciation & Like Integrity
          </h2>
          <p>
            Each authenticated student may appreciate (like/star) a given project at most once. Self-appreciation (liking one's own published work) is disallowed at both frontend and database integrity levels.
          </p>
        </section>
      </div>
    </div>
  );
};
