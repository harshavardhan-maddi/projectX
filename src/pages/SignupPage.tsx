import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Mail, User, Phone, GraduationCap, Building2, Hash, Lock, Github, Linkedin } from 'lucide-react';
import { githubProfileUrl, linkedinProfileUrl } from '../types/links';
import { useAuth, MIN_PASSWORD } from '../context/AuthContext';
import { api } from '../services/api';
import type { College } from '../types';
import { LegoSuccessAnimation } from '../components/lego/LegoSuccessAnimation';
import { AuthShell, AuthField, AuthSelect, AuthSubmit, AuthError, withRedirect } from '../components/auth/AuthShell';

const iconCls = 'w-[18px] h-[18px]';

/** What signing up collects, and why (the full text is on /privacy-policy) */
const DATA_USES: [string, string][] = [
  ['Name, college, department and roll number', 'to create your innovator profile and link you to your college and department.'],
  ['Email and password', 'to sign you in. Your password is stored only in scrambled (hashed) form.'],
  ['Mobile number (optional)', 'kept private unless you choose to show it.'],
  ['GitHub and LinkedIn profiles', 'shown on your profile so others can see your work. GitHub is required, LinkedIn is optional.'],
  ['Your innovations, comments and chats', 'to show your work on ProjectX. Your college, department and the admin can read chats, for safety.'],
  ['Sign-in cookie and IP address', 'to keep you signed in, protect your account and alert you with the device, time and city of each sign-in.'],
];

export const SignupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';
  const { signup, returnUrl, setReturnUrl } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [colleges, setColleges] = useState<College[] | null>(null);
  const [collegeId, setCollegeId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [github, setGithub] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Only colleges and departments created by the administrator can be chosen
  useEffect(() => {
    api.colleges
      .list()
      .then(setColleges)
      .catch(() => {
        setColleges([]);
        setError('Could not load the list of colleges. Please refresh the page.');
      });
  }, []);

  const departments = colleges?.find((c) => c.id === collegeId)?.departments ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters long.`);
      return;
    }
    const githubUrl = githubProfileUrl(github);
    if (!githubUrl) {
      setError('Please enter your GitHub profile, like https://github.com/your-username.');
      return;
    }
    const linkedinUrl = linkedin.trim() ? linkedinProfileUrl(linkedin) : undefined;
    if (linkedinUrl === null) {
      setError('Please enter your LinkedIn profile, like https://www.linkedin.com/in/your-name, or leave it empty.');
      return;
    }
    if (!acceptedPrivacy) {
      setError('Please read and accept the Privacy Policy to create your account.');
      return;
    }

    setLoading(true);
    const result = await signup({
      name,
      collegeId,
      rollNumber,
      departmentId,
      email,
      mobile: mobile || undefined,
      githubUrl,
      linkedinUrl,
      password,
      acceptedPrivacy,
    });
    setLoading(false);

    if (result.success) setSuccess(true);
    else setError(result.error || 'Failed to create student account.');
  };

  const handleSuccessFinished = () => {
    const destination = returnUrl || redirectUrl || '/';
    setReturnUrl(null);
    navigate(destination);
  };

  const eyeToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((s) => !s)}
      className="hover:text-soil-800"
      aria-label={showPassword ? 'Hide password' : 'Show password'}
    >
      {showPassword ? <Eye className={iconCls} /> : <EyeOff className={iconCls} />}
    </button>
  );

  return (
    <AuthShell mode="signup" redirectUrl={redirectUrl} hideBrand={success}>
      {success ? (
        <LegoSuccessAnimation message="Account Created Successfully!" onComplete={handleSuccessFinished} />
      ) : (
        <>
          <AuthError message={error} />

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <AuthField
              label="Full Name"
              required
              autoComplete="name"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              icon={<User className={iconCls} />}
            />

            {colleges && colleges.length === 0 && !error && (
              <div className="p-3 rounded-lg bg-amber-50/90 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed">
                Registration opens once the administrator adds colleges and departments. Please check back soon.
              </div>
            )}

            <AuthSelect
              label="College / University"
              required
              value={collegeId}
              onChange={(e) => {
                setCollegeId(e.target.value);
                setDepartmentId('');
              }}
              icon={<Building2 className={iconCls} />}
              placeholder={colleges === null ? 'Loading colleges…' : 'Select your college'}
              options={(colleges ?? []).map((c) => ({ value: c.id, label: c.name }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <AuthSelect
                label="Department"
                required
                disabled={!collegeId}
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                icon={<GraduationCap className={iconCls} />}
                placeholder={
                  !collegeId ? 'Select a college first' : departments.length ? 'Select department' : 'No departments yet'
                }
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
              />
              <AuthField
                label="Roll Number"
                required
                placeholder="Roll number"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                icon={<Hash className={iconCls} />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <AuthField
                label="Email"
                type="email"
                required
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className={iconCls} />}
              />
              <AuthField
                label="Mobile (optional)"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                icon={<Phone className={iconCls} />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <AuthField
                label="GitHub profile"
                required
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Username or link"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                icon={<Github className={iconCls} />}
              />
              <AuthField
                label="LinkedIn (optional)"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Profile link"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                icon={<Linkedin className={iconCls} />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <AuthField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                action={eyeToggle}
              />
              <AuthField
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                icon={<Lock className={iconCls} />}
              />
            </div>

            <div className="rounded-xl bg-white/90 border border-soil-200 p-3 text-[13px] text-soil-800">
              <details className="group">
                <summary className="cursor-pointer select-none font-semibold text-soil-900 list-none flex items-center justify-between">
                  What we collect and why
                  <span className="text-xs text-sky-700 group-open:hidden">Show</span>
                  <span className="text-xs text-sky-700 hidden group-open:inline">Hide</span>
                </summary>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-soil-700">
                  {DATA_USES.map(([what, why]) => (
                    <li key={what}>
                      <b className="text-soil-900">{what}:</b> {why}
                    </li>
                  ))}
                  <li>We never sell your data or show ads based on it. You can delete your account anytime in Privacy &amp; Settings.</li>
                </ul>
              </details>
              <label className="mt-2.5 flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C94A4A] shrink-0"
                />
                <span>
                  I have read and agree to the{' '}
                  <Link to="/privacy-policy" target="_blank" rel="noopener" className="font-semibold text-sky-700 underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </div>

            <div className="pt-2">
              <AuthSubmit loading={loading} loadingText="Creating your account...">
                Let&rsquo;s Build
              </AuthSubmit>
            </div>
          </form>

          <p className="mt-5 text-center text-[15px] text-soil-800">
            Already have an account?{' '}
            <Link to={withRedirect('/login', redirectUrl)} className="font-bold text-soil-950 hover:text-sky-700">
              Sign In
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
};
