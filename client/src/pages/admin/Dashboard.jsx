import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Hourglass, Inbox, Users, XCircle } from 'lucide-react';

import Skeleton from '../../components/ui/Skeleton';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import { EmptyState, ProgressRing } from '../../components/ui/misc';
import { CountUp, stagger } from '../../components/motion';
import { useStats, useCategoryLabel } from '../../hooks/queries';
import { useAuth } from '../../context/AuthContext';
import { cn, timeAgo } from '../../lib/utils';
import PageHeader from '../../components/layout/PageHeader';

const CARDS = [
  { key: 'total', label: 'Total providers', icon: Users, tone: 'text-ink', to: '/admin/providers' },
  {
    key: 'pending',
    label: 'Waiting for review',
    icon: Hourglass,
    tone: 'text-info',
    to: '/admin/providers?status=pending',
  },
  { key: 'approved', label: 'Approved', icon: CheckCircle2, tone: 'text-ok', to: '/admin/providers?status=approved' },
  { key: 'rejected', label: 'Sent back', icon: XCircle, tone: 'text-bad', to: '/admin/providers?status=rejected' },
];

function StatCard({ label, value, icon: Icon, tone, to }) {
  return (
    <motion.div variants={stagger.item}>
      <Link
        to={to}
        className="card group relative block overflow-hidden p-5 transition-shadow hover:shadow-lift sm:p-6"
      >
        <div className="flex items-center justify-between">
          <Icon className={cn('h-5 w-5', tone)} />
          <ArrowUpRight className="h-4 w-4 -translate-x-1 translate-y-1 text-muted opacity-0 transition group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" />
        </div>
        <p className="mt-6 text-3xl leading-none sm:text-3xl">
          <CountUp value={value} />
        </p>
        <p className="mt-2 text-sm text-muted">{label}</p>
      </Link>
    </motion.div>
  );
}

function SubmissionsChart({ timeline }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...timeline.map((d) => d.count));
  const total = timeline.reduce((a, d) => a + d.count, 0);

  return (
    <motion.section variants={stagger.item} className="card p-6 lg:col-span-2">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg">Submissions</h3>
          <p className="text-sm text-muted">Last 14 days</p>
        </div>
        <div className="text-right">
          <p className="text-2xl leading-none">
            <CountUp value={total} />
          </p>
          <AnimatePresence mode="wait">
            <motion.p
              key={hover ?? 'total'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-1 text-xs text-muted"
            >
              {hover !== null
                ? `${timeline[hover].count} on ${new Date(timeline[hover].date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                : 'applications'}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-8 flex h-48 items-end gap-1.5 sm:gap-2.5" onMouseLeave={() => setHover(null)}>
        {timeline.map((d, i) => {
          const h = (d.count / max) * 100;
          const isToday = i === timeline.length - 1;
          return (
            <div
              key={d.date}
              className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              onMouseEnter={() => setHover(i)}
            >
              <motion.div
                className={cn(
                  'w-full rounded-t-lg rounded-b-sm transition-colors',
                  hover === i ? 'bg-accent-hover' : isToday ? 'bg-accent' : 'bg-accent/25',
                )}
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(h, d.count ? 6 : 2)}%` }}
                transition={{ duration: 0.9, delay: 0.2 + i * 0.035, ease: [0.22, 1, 0.36, 1] }}
              />
              <span className={cn('font-mono text-xs', isToday ? 'text-ink' : 'text-muted')}>
                {new Date(d.date).toLocaleDateString('en-IN', { weekday: 'narrow' })}
              </span>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function ReviewHealth({ stats }) {
  const reviewed = stats.byStatus.approved + stats.byStatus.rejected;
  return (
    <motion.section variants={stagger.item} className="card flex flex-col p-6">
      <h3 className="text-lg">Review health</h3>
      <div className="mt-6 flex flex-col items-center text-center">
        <ProgressRing value={stats.approvalRate} size={124} stroke={9}>
          <div>
            <p className="text-2xl leading-none">{stats.approvalRate}%</p>
            <p className="mt-1 text-xs text-muted">approved</p>
          </div>
        </ProgressRing>
        <p className="mt-3 text-sm text-muted">
          of {reviewed} reviewed application{reviewed === 1 ? '' : 's'}
        </p>
      </div>
      <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-line pt-5">
        <div>
          <dt className="text-sm text-muted">Avg. decision</dt>
          <dd className="mt-1 text-xl leading-none">
            {stats.avgReviewHours === null ? '—' : <CountUp value={stats.avgReviewHours} decimals={1} suffix="h" />}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">In queue</dt>
          <dd className="mt-1 text-xl leading-none">{stats.byStatus.pending}</dd>
        </div>
      </dl>
    </motion.section>
  );
}

function CategoryBars({ data }) {
  const label = useCategoryLabel();
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <motion.section variants={stagger.item} className="card p-6">
      <h3 className="text-lg">Top categories</h3>
      {data.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No data yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data.map((d, i) => (
            <li key={d.category}>
              <div className="mb-1.5 flex justify-between text-sm">
                <span>{label(d.category)}</span>
                <span className="font-mono text-muted">{d.count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-sunken">
                <motion.div
                  className="h-full rounded-full bg-accent"
                  initial={{ width: 0 }}
                  animate={{ width: `${(d.count / max) * 100}%` }}
                  transition={{ duration: 1, delay: 0.3 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}

function Queue({ items }) {
  const label = useCategoryLabel();
  return (
    <motion.section variants={stagger.item} className="card p-6 lg:col-span-2">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg">Review queue</h3>
          <p className="text-sm text-muted">Oldest first</p>
        </div>
        <Button to="/admin/providers?status=pending" variant="secondary" size="sm">
          View all
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Inbox} title="Inbox zero.">
          Nothing waiting for review. Go stretch your legs.
        </EmptyState>
      ) : (
        <ul className="mt-5 divide-y divide-line">
          {items.map((p, i) => (
            <motion.li
              key={p.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.06 }}
            >
              <Link
                to={`/admin/providers/${p.id}`}
                className="group -mx-3 flex items-center gap-4 rounded-lg px-3 py-3.5 transition hover:bg-sunken/60"
              >
                <Avatar providerId={p.id} photo={p.photo} name={p.fullName} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.fullName}</p>
                  <p className="truncate text-xs text-muted">
                    {p.categories.map(label).join(', ') || 'No category'} · {p.location?.city || 'No city'}
                  </p>
                </div>
                <span className="hidden text-xs text-muted sm:block">{timeAgo(p.submittedAt)}</span>
                <ArrowUpRight className="h-4 w-4 text-muted transition group-hover:text-accent" />
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading, isError, refetch } = useStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-80" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="card p-10 text-center">
        <p className="text-xl">Couldn't load the dashboard.</p>
        <Button className="mt-6" variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const values = { total: stats.total, ...stats.byStatus };

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={stagger.item}>
        <PageHeader
          className="mb-2"
          title="Dashboard"
          description={
            `${greeting()}, ${user.name.split(' ')[0]}. ` +
            (stats.byStatus.pending
              ? `${stats.byStatus.pending} application${stats.byStatus.pending === 1 ? ' is' : 's are'} waiting for review.`
              : 'All caught up, nothing is waiting.')
          }
          actions={
            <Button to="/admin/providers?status=pending">
              Start reviewing <ArrowUpRight className="h-4 w-4" />
            </Button>
          }
        />
      </motion.div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {CARDS.map(({ key, ...card }) => (
          <StatCard key={key} {...card} value={values[key] ?? 0} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SubmissionsChart timeline={stats.timeline} />
        <ReviewHealth stats={stats} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Queue items={stats.recentPending} />
        <CategoryBars data={stats.byCategory} />
      </div>
    </motion.div>
  );
}
