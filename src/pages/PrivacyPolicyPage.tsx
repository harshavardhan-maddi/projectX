import React from 'react';

/** Keep in step with PRIVACY_POLICY_VERSION in server/routes/auth.ts (recorded when people sign up) */
const LAST_REVISED = '26 December 2026';

const COLLECTED: { what: string; why: string }[] = [
  { what: 'Name, college, department and roll number', why: 'To create your innovator profile and link you to your college and department, which can then see their students’ work.' },
  { what: 'Email address and password', why: 'To sign you in. Your password is stored only in scrambled (hashed) form; nobody, including the admin, can read it.' },
  { what: 'Mobile number (optional)', why: 'Only if you give it. It is hidden from others unless you choose to show it.' },
  {
    what: 'GitHub profile (required) and LinkedIn profile (optional)',
    why: 'Shown on your public profile so others can see your code and your work.',
  },
  { what: 'Profile details you add (bio, avatar, portfolio link)', why: 'To show on your public profile.' },
  { what: 'Innovations you publish (title, description, problem, solution, links, tools, technologies)', why: 'To show your work to everyone on ProjectX.' },
  { what: 'Stars, comments, saved innovations and connections', why: 'To run these features and tell people about activity on their work.' },
  { what: 'Chat messages', why: 'To deliver them to the person you are chatting with. Your college, your department and the ProjectX admin can read chats, for students’ safety.' },
  { what: 'Private recommendations you send', why: 'Shown only to the innovation’s author and the admin, never on public pages.' },
  { what: 'Sign-in cookie, IP address and a log of important actions', why: 'To keep you signed in, protect accounts from misuse and investigate problems.' },
  {
    what: 'Each sign-in: device type, time and approximate city (from your IP address)',
    why: 'Sent only to you as a "Signed in successfully" alert, so you notice a sign-in that wasn’t you.',
  },
  {
    what: 'Which innovations you open',
    why: 'Each person is counted once as a visitor. The owner is told "someone visited", never who.',
  },
  { what: 'Notification subscription (only if you turn on device notifications)', why: 'To send notifications to your phone or computer. Turning them off or signing out removes it.' },
];

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="text-base font-bold text-soil-900 font-display">{title}</h2>
    {children}
  </section>
);

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-soil-800">
      <div>
        <h1 className="text-3xl font-extrabold text-soil-950 font-display">Privacy Policy</h1>
        <p className="text-xs text-soil-500 mt-1">Last revised: {LAST_REVISED} · ProjectX by Sakith Harvan Technologies</p>
      </div>

      <div className="bg-white border border-soil-200 rounded-3xl p-6 sm:p-8 shadow-subtle space-y-7 text-sm leading-relaxed">
        <p>
          ProjectX is a place for students to publish their innovations and discover each other’s work. This page explains what
          information we take, why we take it, and who can see it. By creating an account or signing in, you agree to it.
        </p>

        <Section title="1. What we collect and why">
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-left text-[13px] border-separate border-spacing-0">
              <thead>
                <tr className="text-soil-500 text-[11px] uppercase tracking-wider">
                  <th className="py-2 px-1 font-bold w-2/5">Information</th>
                  <th className="py-2 px-1 font-bold">Why we use it</th>
                </tr>
              </thead>
              <tbody>
                {COLLECTED.map((r) => (
                  <tr key={r.what} className="align-top">
                    <td className="py-2.5 px-1 border-t border-soil-100 font-semibold text-soil-900 pr-4">{r.what}</td>
                    <td className="py-2.5 px-1 border-t border-soil-100">{r.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="2. Who can see what">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <b>Everyone</b> can see published innovations and your public profile: name, college, department, bio, avatar and
              links. Your <b>email</b> and <b>roll number</b> are shown on your profile unless you hide them; your <b>mobile</b> is
              hidden unless you show it. Change these anytime in <i>Dashboard → Privacy &amp; Settings</i>.
            </li>
            <li>
              <b>Your college and department logins</b> can see their students’ innovations and chats. Every chat a college,
              department or admin login opens is recorded in the activity log.
            </li>
            <li>
              <b>The ProjectX admin</b> can see accounts and content to run and protect the platform.
            </li>
            <li>We do not sell your information, and we do not show ads based on it.</li>
          </ul>
        </Section>

        <Section title="3. On your device">
          <p>
            We use one sign-in cookie to keep you signed in, and your browser’s storage for small things like your Sarva chat
            and whether you dismissed a prompt. There are no tracking or advertising cookies.
          </p>
        </Section>

        <Section title="4. Services we rely on">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Hostinger hosts the website and its database.</li>
            <li>Google Fonts provides the website’s fonts, so your browser connects to Google to load them.</li>
            <li>Your browser’s own push service (from Google, Apple or Mozilla) delivers device notifications, if you turn them on.</li>
            <li>Some advertisement pictures may be loaded from Google Drive.</li>
            <li>
              When you sign in, your IP address is sent to an IP location service (ipwho.is, or ipapi.co if that is
              unavailable) to find the approximate city for your sign-in alert. Nothing else about you is sent.
            </li>
          </ul>
        </Section>

        <Section title="5. Security">
          <p>
            Passwords are stored only as secure hashes and can never be read back. If you forget yours, the ProjectX admin sets a
            new one for you. Sign-in attempts are rate-limited, and important actions are logged.
          </p>
        </Section>

        <Section title="6. Your choices">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Edit your profile and choose what others see in your dashboard.</li>
            <li>Turn device notifications on or off on the Notifications page.</li>
            <li>Delete your own messages, or a whole chat. Deleted messages are erased for everyone.</li>
            <li>
              Delete your account in <i>Dashboard → Privacy &amp; Settings</i>. Your profile, innovations, comments, chats and connections are
              erased with it.
            </li>
          </ul>
        </Section>

        <Section title="7. Questions">
          <p>
            Contact your college, or Sakith Harvan Technologies, the makers of ProjectX. If this policy changes, we will update the
            date at the top.
          </p>
        </Section>
      </div>
    </div>
  );
};
