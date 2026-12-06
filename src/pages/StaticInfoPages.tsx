import React, { useState } from 'react';
import { LegoStateIllustration } from '../components/lego/LegoStateIllustration';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export const AboutPage: React.FC<{ onNavigate: (p: string) => void }> = ({ onNavigate }) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <div className="space-y-3 border-b border-[#E9DDC9] pb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#4A9FC4]">
        About Simply Campus
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#5C4033] text-balance">
        A Centralised Archive for Student Innovation
      </h1>
      <p className="text-base text-[#8B6B4F] leading-relaxed">
        Every semester, college students across India build remarkable hardware prototypes, IoT
        meshes, and software systems during mini-projects, hackathons, and research labs—only for
        those builds to fade once the semester ends. Simply Campus gives those innovations a
        permanent, searchable home.
      </p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
      <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-2">
        <h2 className="font-display font-bold text-[#5C4033]">01. Built for Discovery</h2>
        <p className="text-sm text-[#8B6B4F] leading-relaxed">
          Visitors can freely explore published innovations by category, college, department, and
          technical stack without barriers.
        </p>
      </div>
      <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-2">
        <h2 className="font-display font-bold text-[#5C4033]">02. Credit Every Builder</h2>
        <p className="text-sm text-[#8B6B4F] leading-relaxed">
          Individual and team projects attribute leaders and team members clearly, linking builds
          to verified student portfolios.
        </p>
      </div>
      <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-2">
        <h2 className="font-display font-bold text-[#5C4033]">03. Private Mentorship</h2>
        <p className="text-sm text-[#8B6B4F] leading-relaxed">
          Appreciation counts are public and honest, while constructive recommendations stay
          strictly private between peers and creators.
        </p>
      </div>
    </div>

    <div>
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold"
      >
        Explore Campus Innovations
      </button>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email || '');
  const [type, setType] = useState<'contact' | 'complaint' | 'password_recovery'>('contact');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setStatus('');
    try {
      const res = await apiRequest<{ message: string }>('/api/support', {
        method: 'POST',
        body: JSON.stringify({ email, type, subject, message }),
      });
      setStatus(res.message);
      setSubject('');
      setMessage('');
    } catch (e: any) {
      setErr(e?.message || 'Unable to send support message.');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm text-[#282522] focus:outline-none focus:border-[#4A9FC4] focus:bg-[#FFFFFF]';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#5C4033]">Contact &amp; Support</h1>
        <p className="text-sm text-[#8B6B4F] mt-1">
          Reach our moderation and platform support team for campus onboarding or account help.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4"
      >
        {status && (
          <div className="px-4 py-3 rounded-lg bg-[#87CEEB]/25 border border-[#4A9FC4] text-sm text-[#282522]">
            {status}
          </div>
        )}
        {err && (
          <div className="px-4 py-3 rounded-lg bg-[#5C4033]/5 border border-[#5C4033]/30 text-sm text-[#5C4033]">
            {err}
          </div>
        )}
        <div>
          <label htmlFor="ct-email" className="block text-xs font-semibold text-[#5C4033] mb-1">
            Email Address
          </label>
          <input
            id="ct-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ct-type" className="block text-xs font-semibold text-[#5C4033] mb-1">
            Topic
          </label>
          <select
            id="ct-type"
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            className={inputClass}
          >
            <option value="contact">General Inquiry</option>
            <option value="password_recovery">Account / Password Support</option>
            <option value="complaint">Report / Complaint</option>
          </select>
        </div>
        <div>
          <label htmlFor="ct-subj" className="block text-xs font-semibold text-[#5C4033] mb-1">
            Subject
          </label>
          <input
            id="ct-subj"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#5C4033] mb-1">
            Message
          </label>
          <textarea
            id="ct-msg"
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold disabled:opacity-60"
        >
          {busy ? 'Sending...' : 'Submit Message'}
        </button>
      </form>
    </div>
  );
};

export const PrivacyPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
    <h1 className="font-display text-3xl font-bold text-[#5C4033]">Privacy Policy</h1>
    <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4 text-sm text-[#282522] leading-relaxed">
      <p>
        Simply Campus respects student privacy. Public visitors can browse published project
        summaries, technologies, creator names, college names, and public like counts without
        signing in.
      </p>
      <p>
        <strong>Contact Visibility:</strong> Your email address, mobile number, and roll number
        follow the visibility switches configured in your Dashboard Settings. Hidden fields are
        excluded by the server before data reaches any public viewer.
      </p>
      <p>
        <strong>Private Recommendations:</strong> Recommendations submitted on a project are
        strictly private and accessible only to the project creator and authorized moderators.
      </p>
      <p>
        <strong>Password Security:</strong> Passwords are stored using one-way cryptographic
        hashing. Neither administrators nor other users can view existing passwords.
      </p>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
    <h1 className="font-display text-3xl font-bold text-[#5C4033]">Terms and Conditions</h1>
    <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4 text-sm text-[#282522] leading-relaxed">
      <p>
        Students publishing innovations on Simply Campus confirm that submitted descriptions,
        code repositories, and hardware schematics represent authentic academic or personal builds
        and accurately credit team members.
      </p>
      <p>
        Plagiarized projects, spam, abusive private recommendations, or unsafe external links may
        be flagged and removed by platform administrators.
      </p>
    </div>
  </div>
);

export const NotFoundPage: React.FC<{ onNavigate: (p: string) => void }> = ({ onNavigate }) => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
    <LegoStateIllustration
      kind="not-found"
      action={
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors"
        >
          Go Home
        </button>
      }
    />
  </div>
);

export const LoggedOutPage: React.FC<{ onNavigate: (p: string) => void }> = ({ onNavigate }) => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
    <LegoStateIllustration
      kind="logged-out"
      action={
        <>
          <button
            type="button"
            onClick={() => onNavigate('/auth')}
            className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors"
          >
            Sign In Again
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-[#5C4033] text-sm font-semibold hover:border-[#4A9FC4] transition-colors"
          >
            Explore Innovations
          </button>
        </>
      }
    />
  </div>
);
