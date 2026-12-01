import { FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

interface LocationState {
  from?: {
    pathname: string;
  };
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please check your connection and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#09090B] text-white">
      {/* Left Brand Panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#09090B] via-[#0B1F3A] to-[#0D9488] p-12 lg:flex">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur-sm">
            <GraduationCap className="h-6 w-6 text-teal-300" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight text-white">
              StudySphere CRM
            </p>
            <p className="text-xs font-medium text-teal-200/80">
              Admissions & Counseling Operations
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <span className="inline-flex items-center rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-200">
            Internal Consultancy Workspace
          </span>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white">
            From first inquiry to visa approval, in one place.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Track student leads, verify academic documents, manage university
            applications, and keep counselors aligned without clutter.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-slate-300/80">
          <span>Workspace-scoped</span>
          <span className="h-1 w-1 rounded-full bg-teal-400/60" />
          <span>Role-based access</span>
          <span className="h-1 w-1 rounded-full bg-teal-400/60" />
          <span>Built for speed</span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex w-full flex-col justify-center bg-slate-50 px-6 py-12 text-slate-900 dark:bg-[#09090B] dark:text-slate-100 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F3A] text-teal-300">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                StudySphere CRM
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Counselor & Admin Portal
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Sign in to your workspace
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Enter your StudySphere staff credentials to continue.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@studysphere.com"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
