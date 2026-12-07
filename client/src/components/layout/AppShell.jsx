import { Suspense, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Users,
  UserRound,
  ClipboardCheck,
  Settings,
  LogOut,
  Menu,
  Activity,
  Inbox,
  MailWarning,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useResendVerification } from '../../hooks/queries';
import { errorMessage } from '../../lib/api';
import { Logo, ThemeToggle } from '../ui/misc';
import { Drawer } from '../ui/Modal';
import Skeleton from '../ui/Skeleton';
import { cn, initials } from '../../lib/utils';

const NAV = {
  provider: [
    { to: '/app', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/app/profile', label: 'Profile', icon: UserRound },
    { to: '/app/status', label: 'Application status', icon: ClipboardCheck },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutGrid, end: true },
    { to: '/admin/providers', label: 'Providers', icon: Users },
    { to: '/admin/activity', label: 'Activity log', icon: Activity },
    { to: '/admin/messages', label: 'Messages', icon: Inbox },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
};

function NavItems({ items }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5 p-3">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
              isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken hover:text-ink',
            )
          }
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function UserBlock({ user, onLogout }) {
  return (
    <div className="border-t border-line p-3">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunken text-sm font-medium">
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-sunken hover:text-ink"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function VerifyBanner() {
  const resend = useResendVerification();
  return (
    <div className="border-b border-accent/20 bg-accent-soft">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm sm:px-6 lg:px-8">
        <MailWarning className="h-4 w-4 shrink-0 text-accent" aria-hidden />
        <p className="flex-1 text-ink">
          Confirm your email address. You need it before you can submit your application.
        </p>
        <button
          type="button"
          className="font-medium text-accent hover:underline disabled:opacity-50"
          disabled={resend.isPending || resend.isSuccess}
          onClick={() =>
            resend.mutate(undefined, {
              onSuccess: () => toast.success('Sent. Check your inbox.'),
              onError: (err) => toast.error(errorMessage(err)),
            })
          }
        >
          {resend.isSuccess ? 'Email sent' : 'Resend email'}
        </button>
      </div>
    </div>
  );
}

function PageFallback() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-64" />
    </div>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const [open, setOpen] = useState(false);
  const items = NAV[user.role] ?? [];

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lift"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center justify-between px-5">
          <Logo to={user.role === 'admin' ? '/admin' : '/app'} />
          <ThemeToggle />
        </div>
        {user.role === 'admin' && <p className="px-6 pb-1 text-xs font-medium text-subtle">Admin console</p>}
        <div className="flex-1 overflow-y-auto">
          <NavItems items={items} />
        </div>
        <UserBlock user={user} onLogout={handleLogout} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-sunken"
          aria-label="Open menu"
          aria-expanded={open}
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo to={user.role === 'admin' ? '/admin' : '/app'} />
        <ThemeToggle />
      </header>

      <Drawer open={open} onClose={() => setOpen(false)} title="Menu">
        <div className="flex h-full flex-col">
          <div className="flex-1">
            <NavItems items={items} />
          </div>
          <UserBlock user={user} onLogout={handleLogout} />
        </div>
      </Drawer>

      <div className="lg:pl-64">
        {user.role === 'provider' && !user.emailVerified && <VerifyBanner />}
        <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <Suspense fallback={<PageFallback />}>
            {/* Enter-only transition keyed by path. No exit animation, so a
                slow lazy chunk can never leave the old page stuck half-faded. */}
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              {outlet}
            </motion.div>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
