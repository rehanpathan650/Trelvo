import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleDashed,
  Clock3,
  FileText,
  Hourglass,
  Mail,
  MapPin,
  MessageSquareWarning,
  PenLine,
  Sparkles,
} from 'lucide-react';

import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Avatar from '../../components/ui/Avatar';
import Skeleton from '../../components/ui/Skeleton';
import { ProgressRing } from '../../components/ui/misc';
import { stagger } from '../../components/motion';
import { useMyProfile, useCategoryLabel } from '../../hooks/queries';
import { useAuth } from '../../context/AuthContext';
import { STATUS_META, formatDate, timeAgo, cn } from '../../lib/utils';
import PageHeader from '../../components/layout/PageHeader';

const STATUS_ICON = { draft: CircleDashed, pending: Hourglass, approved: BadgeCheck, rejected: MessageSquareWarning };
const STATUS_BG = {
  draft: 'from-sunken to-surface',
  pending: 'from-info/10 to-surface',
  approved: 'from-ok/15 to-surface',
  rejected: 'from-bad/12 to-surface',
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StatusHero({ provider, completion }) {
  const Icon = STATUS_ICON[provider.status];
  const meta = STATUS_META[provider.status];

  let cta = null;
  if (provider.status === 'draft') {
    cta = (
      <Button to="/app/profile" variant="primary">
        {completion.percent === 0 ? 'Start your profile' : 'Continue where you left off'}{' '}
        <ArrowRight className="h-4 w-4" />
      </Button>
    );
  } else if (provider.status === 'rejected') {
    cta = (
      <Button to="/app/profile" variant="primary">
        Fix and resubmit <ArrowRight className="h-4 w-4" />
      </Button>
    );
  } else if (provider.status === 'pending') {
    cta = (
      <Button to="/app/profile" variant="secondary">
        <PenLine className="h-4 w-4" /> Edit while you wait
      </Button>
    );
  }

  return (
    <motion.section
      variants={stagger.item}
      className={cn('card relative overflow-hidden bg-gradient-to-br p-7 sm:p-9', STATUS_BG[provider.status])}
    >
      <motion.div
        className="pointer-events-none absolute -right-10 -top-10 opacity-[0.07]"
        animate={provider.status === 'pending' ? { rotate: 360 } : {}}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        aria-hidden
      >
        <Icon className="h-64 w-64" strokeWidth={1} />
      </motion.div>

      <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <StatusBadge status={provider.status} size="md" />
          <h2 className="mt-4 text-2xl leading-tight sm:text-3xl">
            {provider.status === 'approved' && (
              <>
                You're <span className="text-ok">live.</span>
              </>
            )}
            {provider.status === 'pending' && (
              <>
                Your application is <span className="text-info">in review.</span>
              </>
            )}
            {provider.status === 'rejected' && (
              <>
                A few things <span className="text-bad">need fixing.</span>
              </>
            )}
            {provider.status === 'draft' && (
              <>
                Let's finish your <span className="text-accent">profile.</span>
              </>
            )}
          </h2>
          <p className="mt-3 text-muted">{meta.blurb}</p>
          {provider.submittedAt && provider.status === 'pending' && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <Clock3 className="h-4 w-4" /> Submitted {timeAgo(provider.submittedAt)}
            </p>
          )}
          {cta && <div className="mt-7">{cta}</div>}
        </div>

        <ProgressRing value={completion.percent} size={132} stroke={9} className="shrink-0 self-start sm:self-center">
          <div className="text-center">
            <p className="text-2xl leading-none">{completion.percent}%</p>
            <p className="mt-1 text-xs text-muted">complete</p>
          </div>
        </ProgressRing>
      </div>

      {provider.status === 'rejected' && provider.rejectionReason && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="relative mt-8 rounded-lg border border-bad/20 bg-surface/80 p-5"
        >
          <p className="eyebrow !text-bad">Reviewer's note</p>
          <p className="mt-2 leading-relaxed">“{provider.rejectionReason}”</p>
        </motion.div>
      )}
    </motion.section>
  );
}

function Checklist({ completion }) {
  const all = [
    ['phone', 'Phone number'],
    ['bio', 'Short bio'],
    ['photo', 'Profile photo'],
    ['categories', 'Service categories'],
    ['skills', 'Skills'],
    ['experience', 'Experience'],
    ['location', 'Service location'],
    ['doc:id_proof', 'Government ID'],
    ['doc:address_proof', 'Address proof'],
  ];
  const missing = new Set(completion.missing.map((m) => m.key));

  return (
    <motion.section variants={stagger.item} className="card p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg">Checklist</h3>
        <span className="font-mono text-xs text-muted">
          {all.length - missing.size}/{all.length}
        </span>
      </div>
      <ul className="mt-5 space-y-1">
        {all.map(([key, label], i) => {
          const done = !missing.has(key);
          return (
            <motion.li
              key={key}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.04 }}
              className="flex items-center gap-3 rounded-xl px-2 py-2"
            >
              <span
                className={cn(
                  'flex h-5 w-5 items-center justify-center rounded-full border transition-colors',
                  done ? 'border-ok bg-ok text-white' : 'border-line',
                )}
              >
                {done && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className={cn('text-sm', done ? 'text-muted line-through decoration-line' : 'text-ink')}>
                {label}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </motion.section>
  );
}

const JOURNEY = [
  { key: 'profile', title: 'Build your profile', body: 'Details, services, area and two documents.' },
  { key: 'review', title: 'We review it', body: 'A real person checks your documents, usually within 48 hours.' },
  { key: 'decision', title: 'You hear back', body: 'Approved, or a note on exactly what to fix.' },
  { key: 'live', title: 'You go live', body: 'Customers in your area can find and book you.' },
];
const JOURNEY_INDEX = { draft: 0, pending: 1, rejected: 2, approved: 3 };

// Where the provider is in the whole process, so "pending" never feels like
// a black box.
export function Journey({ status, email }) {
  const current = JOURNEY_INDEX[status] ?? 0;
  return (
    <motion.section variants={stagger.item} initial="hidden" animate="show" className="card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg">What happens next</h3>
        <span className="text-sm text-muted">
          Step {current + 1} of {JOURNEY.length}
        </span>
      </div>
      <ol className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-4 sm:gap-4">
        {JOURNEY.map((step, i) => {
          const done = i < current || status === 'approved';
          const active = i === current && status !== 'approved';
          const needsFix = active && status === 'rejected';
          return (
            <li key={step.key} className="relative flex gap-3 sm:block">
              {i < JOURNEY.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute left-[13px] top-8 h-[calc(100%-4px)] w-px sm:left-8 sm:top-[13px] sm:h-px sm:w-[calc(100%-24px)]',
                    done ? 'bg-accent' : 'bg-line',
                  )}
                />
              )}
              <span
                className={cn(
                  'relative z-[1] flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                  done && 'border-accent bg-accent text-accent-ink',
                  active && !needsFix && 'border-accent bg-accent-soft text-accent ring-4 ring-accent/15',
                  needsFix && 'border-bad bg-bad/10 text-bad ring-4 ring-bad/15',
                  !done && !active && 'border-line bg-surface text-subtle',
                )}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <div className="sm:mt-3">
                <p className={cn('text-sm font-medium', !done && !active && 'text-muted')}>
                  {needsFix ? 'Make the changes' : step.title}
                </p>
                <p className="mt-0.5 text-sm leading-snug text-muted">
                  {needsFix
                    ? 'Fix what the reviewer flagged and resubmit. It goes back to the front of the queue.'
                    : step.body}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      {email && (
        <p className="mt-6 flex items-start gap-2 rounded-lg bg-sunken px-4 py-3 text-sm text-muted">
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            We email <span className="font-medium text-ink">{email}</span> at every step, so you don't need to keep
            checking.
          </span>
        </p>
      )}
    </motion.section>
  );
}

export function Timeline({ history }) {
  const items = [...history].reverse();
  return (
    <motion.section variants={stagger.item} className="card p-6">
      <h3 className="text-lg">Activity</h3>
      {items.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-lg border border-dashed border-line px-6 py-10 text-center">
          <Clock3 className="h-6 w-6 text-subtle" />
          <p className="mt-3 font-medium">Nothing here yet</p>
          <p className="mt-1 max-w-xs text-sm text-muted">
            Once you submit, every update to your application shows up here with the date and any reviewer notes.
          </p>
        </div>
      ) : (
        <ol className="relative mt-6 space-y-6 border-l border-line pl-6">
          {items.map((h, i) => (
            <motion.li
              key={`${h.status}-${h.at}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.06 }}
              className="relative"
            >
              <span
                className={cn(
                  'absolute -left-[31px] top-1 h-3 w-3 rounded-full ring-4 ring-surface',
                  { draft: 'bg-muted', pending: 'bg-info', approved: 'bg-ok', rejected: 'bg-bad' }[h.status],
                )}
              />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={h.status} />
                <span className="text-xs text-muted">{formatDate(h.at, { hour: 'numeric', minute: '2-digit' })}</span>
              </div>
              {h.note && <p className="mt-1.5 text-sm text-muted">{h.note}</p>}
            </motion.li>
          ))}
        </ol>
      )}
    </motion.section>
  );
}

function ProfileSnapshot({ provider }) {
  const label = useCategoryLabel();
  return (
    <motion.section variants={stagger.item} className="card p-6">
      <div className="flex items-center gap-4">
        <Avatar providerId={provider.id} photo={provider.photo} name={provider.fullName} size={56} />
        <div className="min-w-0">
          <p className="truncate font-medium">{provider.fullName}</p>
          <p className="truncate text-sm text-muted">{provider.headline || 'No headline yet'}</p>
        </div>
      </div>
      <dl className="mt-6 space-y-4 text-sm">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <dd>
            {provider.categories.length ? (
              provider.categories.map(label).join(', ')
            ) : (
              <span className="text-muted">No categories yet</span>
            )}
          </dd>
        </div>
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <dd>
            {provider.location?.city ? (
              `${provider.location.city}, ${provider.location.state} · ${provider.location.serviceRadiusKm} km radius`
            ) : (
              <span className="text-muted">No location yet</span>
            )}
          </dd>
        </div>
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <dd>
            {provider.documents.length} document{provider.documents.length === 1 ? '' : 's'} uploaded
          </dd>
        </div>
      </dl>
      <Link to="/app/profile" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium link">
        {provider.isEditable ? 'Edit profile' : 'View profile'} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </motion.section>
  );
}

export default function ProviderHome() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useMyProfile();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-72 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="card p-10 text-center">
        <p className="text-xl">Couldn't load your profile.</p>
        <Button className="mt-6" variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { provider, completion } = data;

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={stagger.item}>
        <PageHeader
          className="mb-2"
          title={`${greeting()}, ${user.name.split(' ')[0]}`}
          description={formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: undefined })}
        />
      </motion.div>

      <StatusHero provider={provider} completion={completion} />

      {provider.status !== 'approved' && <Journey status={provider.status} email={user.email} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Checklist completion={completion} />
        <ProfileSnapshot provider={provider} />
        <Timeline history={provider.history} />
      </div>
    </motion.div>
  );
}
