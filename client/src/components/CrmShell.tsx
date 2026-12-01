import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FileCheck2,
  GraduationCap,
  Inbox,
  Kanban,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ROLE_LABELS } from '../types/auth';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leads', label: 'Lead Inbox', icon: Inbox },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/applications', label: 'Applications', icon: FileCheck2 },
  { to: '/settings', label: 'Team & Settings', icon: Settings },
];

export function CrmShell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initials = user?.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09090B] dark:text-slate-100">
      {/* Fixed Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-gradient-to-b from-[#09090B] via-[#0B1F3A] to-[#0D9488] text-white shadow-xl">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
              <GraduationCap className="h-5 w-5 text-teal-300" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white">
                StudySphere CRM
              </p>
              <p className="truncate text-[11px] font-medium text-teal-200/80">
                {user?.workspace.name || 'StudySphere'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Scrollable Navigation */}
        <nav
          aria-label="Primary CRM Navigation"
          className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white',
                ].join(' ')
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-teal-300" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pinned Bottom User Profile & Sign Out */}
        <div className="border-t border-white/15 bg-black/25 p-3 backdrop-blur-sm">
          <div className="mb-2.5 flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D9488] text-xs font-bold text-white ring-2 ring-white/20">
              {initials || 'SS'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user?.name}
              </p>
              <span className="mt-0.5 inline-flex items-center rounded-full bg-teal-400/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-200">
                {user ? ROLE_LABELS[user.role] : 'Staff'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="pl-64">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
