import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Settings,
  Shield,
  UserPlus,
  Users,
  Webhook,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { ROLE_LABELS } from '../../types/auth';
import { fetchWebhookInfo } from '../leads/leadsApi';
import { ChangePasswordCard } from './ChangePasswordCard';
import {
  createTeamMember,
  fetchTeamMembers,
  rotateWebhookSecret,
  TeamMemberRecord,
  updateTeamMember,
} from './settingsApi';

export function SettingsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdminOrManager =
    user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [members, setMembers] = useState<TeamMemberRecord[]>([]);
  const [webhookSecret, setWebhookSecret] = useState('');
  const [endpointPath, setEndpointPath] = useState(
    '/api/webhooks/studysphere-lead'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add Member Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'COUNSELOR' | 'MANAGER'>('COUNSELOR');
  const [isCreatingMember, setIsCreatingMember] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  // Webhook UI state
  const [revealSecret, setRevealSecret] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);

  const loadSettingsData = useCallback(async () => {
    if (!isAdminOrManager) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [teamRes, webhookRes] = await Promise.all([
        fetchTeamMembers(),
        fetchWebhookInfo(),
      ]);
      setMembers(teamRes.members);
      setWebhookSecret(webhookRes.webhookSecret);
      setEndpointPath(webhookRes.endpointPath);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to load workspace settings.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAdminOrManager]);

  useEffect(() => {
    void loadSettingsData();
  }, [loadSettingsData]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCreateMember = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsCreatingMember(true);
    try {
      const { member } = await createTeamMember({
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      setMembers((prev) => [...prev, member]);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('COUNSELOR');
      setShowAddForm(false);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to create team member.'
      );
    } finally {
      setIsCreatingMember(false);
    }
  };

  const handleToggleActive = async (member: TeamMemberRecord) => {
    setBusyMemberId(member.id);
    setErrorMessage(null);
    try {
      const { member: updated } = await updateTeamMember(member.id, {
        isActive: !member.isActive,
      });
      setMembers((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to update team member status.'
      );
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRoleChange = async (
    member: TeamMemberRecord,
    role: 'MANAGER' | 'COUNSELOR'
  ) => {
    setBusyMemberId(member.id);
    setErrorMessage(null);
    try {
      const { member: updated } = await updateTeamMember(member.id, { role });
      setMembers((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to update team member role.'
      );
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRotateSecret = async () => {
    const confirmed = window.confirm(
      'Rotating the webhook secret will immediately invalidate the previous secret. Update StudySphere website environment variables right after rotating. Continue?'
    );
    if (!confirmed) return;

    setIsRotating(true);
    setErrorMessage(null);
    try {
      const res = await rotateWebhookSecret();
      setWebhookSecret(res.webhookSecret);
      setRevealSecret(true);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to rotate webhook secret.'
      );
    } finally {
      setIsRotating(false);
    }
  };

  if (!isAdminOrManager) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Account & Workspace
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your StudySphere CRM profile and permissions
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3 dark:border-slate-800">
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Name
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {user?.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Role
              </dt>
              <dd className="mt-1 font-semibold text-[#0D9488]">
                {user ? ROLE_LABELS[user.role] : 'Counselor'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Workspace
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {user?.workspace.name}
              </dd>
            </div>
          </dl>
        </div>

        <ChangePasswordCard />
      </div>
    );
  }

  const integrationSnippet = `// StudySphere Public Website (Express Backend)
// Fire non-blocking lead sync after saving consultation/event inquiry
fetch(\`\${process.env.CRM_BASE_URL}${endpointPath}\`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-webhook-secret': process.env.CRM_WEBHOOK_SECRET,
  },
  body: JSON.stringify({
    fullName,
    email,
    phone,
    preferredCountry,
    studyLevel,
    source: 'WEBSITE_CONTACT',
    message,
  }),
}).catch((err) => console.error('CRM webhook sync failed:', err));`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Team & Workspace Settings
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage counselors, role permissions, and StudySphere website webhook sync
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#0D9488]" />
            <span>Loading settings...</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Team Management */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-7 dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#0D9488]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Team Members ({members.length})
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{showAddForm ? 'Close Form' : 'Add Member'}</span>
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={(e) => void handleCreateMember(e)}
                className="mt-4 rounded-xl border border-teal-200/70 bg-teal-50/40 p-4 dark:border-teal-800/50 dark:bg-teal-950/20"
              >
                <p className="mb-3 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Create Counselor or Manager Account
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Full Name *"
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Email Address *"
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Temporary Password (min 6 chars) *"
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as 'COUNSELOR' | 'MANAGER')
                    }
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="COUNSELOR">Counselor</option>
                    <option value="MANAGER">Manager</option>
                  </select>
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={isCreatingMember}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                  >
                    {isCreatingMember && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Create Account</span>
                  </button>
                </div>
              </form>
            )}

            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
              {members.map((member) => {
                const isSelf = member.id === user?.id;
                const isSuperAdminAccount = member.role === 'SUPER_ADMIN';
                const isBusy = busyMemberId === member.id;

                return (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {member.name}
                        </span>
                        {isSelf && (
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300">
                            You
                          </span>
                        )}
                        {!member.isActive && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.email} · {member._count.assignedLeads} assigned
                        leads
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isSuperAdminAccount ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          <Shield className="h-3 w-3 text-[#0D9488]" />
                          {ROLE_LABELS[member.role]}
                        </span>
                      ) : (
                        <select
                          aria-label={`Role for ${member.name}`}
                          value={member.role}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handleRoleChange(
                              member,
                              e.target.value as 'MANAGER' | 'COUNSELOR'
                            )
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <option value="COUNSELOR">Counselor</option>
                          <option value="MANAGER">Manager</option>
                        </select>
                      )}

                      {!isSelf && !isSuperAdminAccount && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(member)}
                          className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                            member.isActive
                              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          }`}
                        >
                          {member.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* StudySphere Website Webhook Integration */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-5 dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <Webhook className="h-4 w-4 text-[#0D9488]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                StudySphere Website Sync
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Webhook Endpoint Path
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <code className="flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {endpointPath}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopy('endpoint', endpointPath)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {copiedKey === 'endpoint' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'endpoint' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <KeyRound className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>x-webhook-secret</span>
                  </label>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      disabled={isRotating}
                      onClick={() => void handleRotateSecret()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50 dark:text-rose-400"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${isRotating ? 'animate-spin' : ''}`}
                      />
                      <span>Rotate Secret</span>
                    </button>
                  )}
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <code className="flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {revealSecret
                      ? webhookSecret
                      : '••••••••••••••••••••••••••••'}
                  </code>
                  <button
                    type="button"
                    onClick={() => setRevealSecret((prev) => !prev)}
                    aria-label={
                      revealSecret ? 'Hide secret' : 'Reveal secret'
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {revealSecret ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy('secret', webhookSecret)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {copiedKey === 'secret' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'secret' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Express Integration Snippet
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy('snippet', integrationSnippet)
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
                  >
                    {copiedKey === 'snippet' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedKey === 'snippet' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="no-scrollbar overflow-x-auto rounded-xl bg-[#09090B] p-3.5 text-[11px] leading-relaxed text-teal-200">
                  <code>{integrationSnippet}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      <ChangePasswordCard />
    </div>
  );
}
