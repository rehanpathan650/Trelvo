import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { useAuth, homeFor } from '../../context/AuthContext';
import { Logo, ThemeToggle } from '../ui/misc';
import { Drawer } from '../ui/Modal';
import Button from '../ui/Button';
import { cn } from '../../lib/utils';

const LINKS = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/categories', label: 'Categories' },
  { to: '/faq', label: 'FAQ' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-colors duration-200',
        scrolled ? 'border-line bg-paper/85 backdrop-blur-md' : 'border-transparent bg-transparent',
      )}
    >
      <div className="container-x flex h-16 items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'text-ink' : 'text-muted hover:text-ink',
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {user ? (
            <Button to={homeFor(user)} size="sm" className="hidden sm:inline-flex">
              Open dashboard
            </Button>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                Sign in
              </Button>
              <Button to="/register" size="sm" className="hidden sm:inline-flex">
                Apply now
              </Button>
            </>
          )}
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-sunken md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title="Menu" side="right">
        <nav aria-label="Mobile" className="flex flex-col p-3">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  'flex h-12 items-center rounded-lg px-3 text-base font-medium',
                  isActive ? 'bg-accent-soft text-accent' : 'hover:bg-sunken',
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="grid grid-cols-1 gap-2 border-t border-line p-4">
          {user ? (
            <Button to={homeFor(user)}>Open dashboard</Button>
          ) : (
            <>
              <Button to="/register">Apply now</Button>
              <Button to="/login" variant="secondary">
                Sign in
              </Button>
            </>
          )}
        </div>
      </Drawer>
    </header>
  );
}

const FOOTER = [
  {
    title: 'Product',
    links: [
      ['/how-it-works', 'How it works'],
      ['/categories', 'Categories'],
      ['/faq', 'FAQ'],
      ['/register', 'Apply as a provider'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['/about', 'About'],
      ['/contact', 'Contact'],
      ['/security', 'Security'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['/privacy', 'Privacy policy'],
      ['/terms', 'Terms of service'],
    ],
  },
];

function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted">
            Where home service professionals apply once, get verified by real people, and start taking work.
          </p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold">{col.title}</h2>
            <ul className="mt-4 space-y-3">
              {col.links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-muted transition-colors hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-2 py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Trelvo. All rights reserved.</p>
          <p>Made in Bengaluru.</p>
        </div>
      </div>
    </footer>
  );
}

export default function SiteLayout() {
  const outlet = useOutlet();
  const { pathname } = useLocation();
  // Braces matter: newer Chrome returns a Promise from scrollTo, and React
  // would try to call that as a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lift"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            {outlet}
          </motion.div>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
