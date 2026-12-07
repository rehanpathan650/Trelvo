import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BadgeCheck, Check, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Logo, ThemeToggle } from '../../components/ui/misc';
import { PageTransition } from '../../components/motion';
import { useDocumentTitle } from '../../components/layout/PageHeader';

const POINTS = [
  'Save your progress and finish later',
  'See exactly what is missing before you submit',
  'Most applications decided within 48 hours',
];

const CHECKS = ['Profile details', 'Services and skills', 'Service area', 'ID and address proof'];

// A small, self-playing preview of an application getting approved. Purely
// decorative, so it is hidden from assistive tech with the rest of the panel.
function PreviewCard() {
  const reduce = useReducedMotion();
  const appear = (delay) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.4 } };
  return (
    <motion.div
      {...appear(0.1)}
      className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8A99FF]/20 text-sm font-semibold text-[#C7CEFF]">
            AK
          </span>
          <div>
            <p className="text-sm font-medium text-white">Anita Kulkarni</p>
            <p className="text-xs text-white/60">Electrician · Pune</p>
          </div>
        </div>
        <motion.span
          {...(reduce
            ? {}
            : { initial: { opacity: 0, scale: 0.8 }, animate: { opacity: 1, scale: 1 }, transition: { delay: 1.5 } })}
          className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-300"
        >
          <BadgeCheck className="h-3.5 w-3.5" /> Approved
        </motion.span>
      </div>
      <ul className="mt-5 space-y-2.5">
        {CHECKS.map((c, i) => (
          <motion.li key={c} {...appear(0.4 + i * 0.2)} className="flex items-center gap-2.5 text-sm text-white/80">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8A99FF] text-[#0B0E14]">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            {c}
          </motion.li>
        ))}
      </ul>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full bg-[#8A99FF]"
          initial={reduce ? false : { width: '20%' }}
          animate={{ width: '100%' }}
          transition={{ delay: 0.4, duration: 1.1, ease: 'easeOut' }}
        />
      </div>
      <p className="mt-3 text-xs text-white/50">Reviewed in 31 hours</p>
    </motion.div>
  );
}

export default function AuthLayout({ title, subtitle, children, footer, docTitle }) {
  useDocumentTitle(docTitle ?? title);
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,560px)]">
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between px-4 sm:px-8">
          <Logo />
          <ThemeToggle />
        </header>
        <main id="main" className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <PageTransition className="w-full max-w-[400px]">
            <h1 className="text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-sm text-muted">{footer}</div>}
          </PageTransition>
        </main>
        <footer className="flex flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted sm:px-8">
          <Link to="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-ink">
            Terms
          </Link>
          <Link to="/contact" className="hover:text-ink">
            Help
          </Link>
        </footer>
      </div>

      {/* Same deep panel in light and dark mode, so it reads as a brand surface. */}
      <aside className="relative hidden overflow-hidden bg-[#0B0E14] lg:block" aria-hidden>
        <div className="absolute inset-0 bg-grid opacity-[0.06] invert" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#3B4FD8]/50 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#0E7490]/30 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between gap-10 p-12 text-white">
          <div className="flex flex-1 items-center justify-center">
            <PreviewCard />
          </div>
          <div>
            <p className="text-3xl font-semibold leading-tight tracking-tight">
              Get verified once. Get booked for years.
            </p>
            <ul className="mt-6 space-y-3">
              {POINTS.map((p) => (
                <li key={p} className="flex items-center gap-3 text-white/75">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#8A99FF]" />
                  {p}
                </li>
              ))}
            </ul>
            <p className="mt-8 flex items-center gap-2 border-t border-white/10 pt-6 text-sm text-white/55">
              <ShieldCheck className="h-4 w-4" /> Your documents stay private. Only our review team can open them.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
