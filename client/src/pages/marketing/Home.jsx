import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  ShieldCheck,
  UserRoundPen,
  Send,
} from 'lucide-react';
import { useDocumentTitle } from '../../components/layout/PageHeader';
import { SplitHeadline, Reveal, CountUp } from '../../components/motion';
import Button from '../../components/ui/Button';
import { Badge } from '../../components/ui/misc';
import Accordion from '../../components/ui/Accordion';
import { useMeta } from '../../hooks/queries';
import { SectionHeading, CtaBand } from './shared';
import { FAQS } from './Faq';

const STEPS = [
  {
    icon: UserRoundPen,
    title: 'Create your profile',
    body: 'Tell us what you do, where you work and how long you have been at it.',
  },
  {
    icon: FileCheck2,
    title: 'Upload your documents',
    body: 'A government ID and an address proof. Certificates help but are optional.',
  },
  { icon: Send, title: 'Submit for review', body: 'A real person checks everything, usually within two working days.' },
  {
    icon: BadgeCheck,
    title: 'Get approved',
    body: 'Your verified profile goes live and customers nearby can book you.',
  },
];

function HeroPreview() {
  const reduce = useReducedMotion();
  const rows = [
    { label: 'Profile details', done: true },
    { label: 'Services and skills', done: true },
    { label: 'Service area', done: true },
    { label: 'ID and address proof', done: true },
  ];
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
      aria-hidden
    >
      <div className="card p-6 shadow-lift">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted">Application</p>
            <p className="mt-0.5 text-lg font-semibold">Ravi Kumar, Electrician</p>
          </div>
          <Badge tone="warn" dot>
            In review
          </Badge>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-sunken">
          <motion.div
            className="h-full rounded-full bg-accent"
            initial={{ width: reduce ? '100%' : '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.4, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <ul className="mt-5 space-y-3">
          {rows.map((r, i) => (
            <motion.li
              key={r.label}
              initial={reduce ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 + i * 0.12 }}
              className="flex items-center gap-3 text-sm"
            >
              <CheckCircle2 className="h-5 w-5 text-ok" />
              {r.label}
            </motion.li>
          ))}
        </ul>
        <div className="mt-6 flex items-center gap-3 rounded-lg bg-sunken p-3 text-sm text-muted">
          <Clock className="h-4 w-4 shrink-0" />
          Submitted 3 hours ago. Typical review time is under 48 hours.
        </div>
      </div>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5 }}
        className="card absolute -bottom-6 -left-4 hidden items-center gap-3 px-4 py-3 shadow-lift sm:flex"
      >
        <ShieldCheck className="h-5 w-5 text-accent" />
        <span className="text-sm font-medium">Documents are encrypted and private</span>
      </motion.div>
    </motion.div>
  );
}

// The step list fills a progress rail as it scrolls through the viewport.
function Steps() {
  const scope = useRef(null);
  const reduce = useReducedMotion();

  useGSAP(
    () => {
      if (reduce) return;
      gsap.fromTo(
        '[data-rail]',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: scope.current, start: 'top 70%', end: 'bottom 60%', scrub: 0.6 },
        },
      );
      gsap.utils.toArray('[data-step]').forEach((el) => {
        gsap.from(el, {
          opacity: 0.25,
          x: 16,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 75%', toggleActions: 'play none none reverse' },
        });
      });
    },
    { scope, dependencies: [reduce] },
  );

  return (
    <div ref={scope} className="relative">
      <div className="absolute bottom-6 left-5 top-6 w-px bg-line" aria-hidden>
        <div data-rail className="h-full w-full origin-top bg-accent" />
      </div>
      <ol className="space-y-10">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} data-step className="relative flex gap-5">
            <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-accent shadow-xs">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div className="pt-1.5">
              <p className="text-sm text-muted">Step {i + 1}</p>
              <h3 className="mt-1 text-xl">{title}</h3>
              <p className="mt-2 max-w-md text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const STATS = [
  { value: 48, suffix: 'h', label: 'typical review time' },
  { value: 14, suffix: '', label: 'service categories' },
  { value: 100, suffix: '%', label: 'applications read by a person' },
];

export default function Home() {
  useDocumentTitle('Get verified once, get booked for years');
  const { data: meta } = useMeta();
  const categories = meta?.categories ?? [];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-60" aria-hidden />
        <div className="container-x relative grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:pb-28">
          <div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <Badge tone="accent">Now onboarding in 12 cities</Badge>
            </motion.div>
            <SplitHeadline
              text="Get verified once. Get *booked* for years."
              className="mt-5 text-5xl font-semibold sm:text-6xl"
            />
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-6 max-w-xl text-lg text-muted"
            >
              Trelvo is where electricians, cleaners, tutors and every trade in between apply, prove who they are, and
              start taking work. One application. Reviewed by people. Decided in days.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.65 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Button to="/register" size="lg">
                Start your application <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/how-it-works" size="lg" variant="secondary">
                How it works
              </Button>
            </motion.div>
            <p className="mt-6 flex items-center gap-2 text-sm text-muted">
              <Lock className="h-4 w-4" aria-hidden /> Free to apply. Your documents are only seen by our review team.
            </p>
          </div>
          <HeroPreview />
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-line bg-surface">
        <dl className="container-x grid gap-8 py-10 sm:grid-cols-3">
          {STATS.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-4xl font-semibold tracking-tight">
                <CountUp value={s.value} suffix={s.suffix} />
              </dd>
              <dd className="mt-1 text-muted">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* How it works */}
      <section className="container-x grid gap-14 py-24 lg:grid-cols-2">
        <Reveal>
          <SectionHeading eyebrow="How it works" title="Four steps between you and your first booking.">
            No calls to schedule, no office to visit. You fill in your profile at your own pace, and we tell you exactly
            what is missing before you submit.
          </SectionHeading>
          <Button to="/how-it-works" variant="secondary" className="mt-8">
            Read the details <ArrowRight className="h-4 w-4" />
          </Button>
        </Reveal>
        <Steps />
      </section>

      {/* Categories */}
      <section className="border-y border-line bg-surface py-24">
        <div className="container-x">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="Categories" title="If you are good at it, there is a place for it." />
            <Link to="/categories" className="link inline-flex items-center gap-1">
              All categories <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 8).map((c, i) => (
              <Reveal as="li" key={c.value} delay={i * 0.04} className="rounded-xl border border-line bg-paper p-5">
                <h3 className="text-base">{c.label}</h3>
                <p className="mt-1 text-sm text-muted">{c.description}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Trust */}
      <section className="container-x py-24">
        <Reveal>
          <SectionHeading eyebrow="Trust" title="Built so customers can trust you, and you can trust us." center />
        </Reveal>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Private by default',
              body: 'Documents are stored privately and only opened by the reviewer handling your application. Every view is logged.',
            },
            {
              icon: BadgeCheck,
              title: 'Reviewed by people',
              body: 'No black-box scoring. If something is missing, you get a written note explaining exactly what to fix.',
            },
            {
              icon: Clock,
              title: 'Fast, and honest about it',
              body: 'Most applications are decided within 48 hours. You can see where yours is at any time.',
            },
          ].map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delay={i * 0.08} className="card p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg">{title}</h3>
              <p className="mt-2 text-muted">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Quote */}
      <section className="border-y border-line bg-surface py-20">
        <Reveal className="container-x max-w-3xl text-center">
          <blockquote className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">
            “I sent my documents on a Monday night. On Wednesday morning I had a note saying my address proof was too
            old. Fixed it, resubmitted, approved by lunch.”
          </blockquote>
          <p className="mt-6 text-muted">Meena Iyer, home salon professional, Chennai</p>
        </Reveal>
      </section>

      {/* FAQ preview */}
      <section className="container-x grid gap-12 py-24 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <SectionHeading eyebrow="FAQ" title="Questions people ask before applying." />
          <Link to="/faq" className="link mt-6 inline-flex items-center gap-1">
            Read all questions <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <Accordion items={FAQS.slice(0, 4)} />
      </section>

      <CtaBand />
    </>
  );
}
