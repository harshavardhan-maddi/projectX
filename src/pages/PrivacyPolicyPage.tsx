import React from 'react';
import { ShieldCheck, Lock, Eye } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-soil-800">
      <div>
        <h1 className="text-3xl font-extrabold text-soil-950 font-display">
          Privacy Policy
        </h1>
        <p className="text-xs text-soil-500 mt-1">
          Last revised: September 2026 • ProjectX Governance
        </p>
      </div>

      <div className="bg-white border border-soil-200 rounded-3xl p-8 shadow-subtle space-y-6 text-sm leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            1. Private Technical Recommendations
          </h2>
          <p>
            ProjectX guarantees that all technical recommendations, advice, and peer remarks submitted through the recommendation workflow remain <strong>strictly confidential</strong>. They are never rendered on public project pages or disclosed to other visitors. Only the verified project author and authorized platform moderators have access.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            2. Student Contact & Roll Number Controls
          </h2>
          <p>
            Every registered student maintains granular control over their profile visibility. Through their personal Settings panel, students can independently toggle whether their Email ID, Mobile Number, and College Roll Number are visible to other verified students or hidden from public view.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            3. Password Security & Zero Exposure
          </h2>
          <p>
            In accordance with strict security standards, user passwords are encrypted cryptographically and are never stored in plain text. Neither administrators nor faculty mentors can access, retrieve, or manually view passwords. Password reset links are dispatched exclusively through verified email mechanisms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-soil-900 font-display">
            4. Public vs Private Data Separation
          </h2>
          <p>
            Project titles, categories, short descriptions, technology stacks, publisher names, and cumulative like counts are publicly visible to facilitate national discovery. Full project schematics and detail views require authentication to prevent automated data scraping and ensure safe campus networking.
          </p>
        </section>
      </div>
    </div>
  );
};
