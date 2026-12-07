import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Loader2, MapPin, Search, SearchX, X } from 'lucide-react';

import Avatar from '../../components/ui/Avatar';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/misc';
import { useProviders, useMeta, useCategoryLabel } from '../../hooks/queries';
import { useDebounce } from '../../hooks/useDebounce';
import { cn, formatDate } from '../../lib/utils';
import PageHeader from '../../components/layout/PageHeader';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'In review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Needs changes' },
  { value: 'draft', label: 'Draft' },
];

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'submitted', label: 'Recently submitted' },
  { value: 'name', label: 'Name A–Z' },
];

const LIMIT = 10;

export default function Providers() {
  const [params, setParams] = useSearchParams();
  const { data: meta } = useMeta();
  const label = useCategoryLabel();

  const status = params.get('status') ?? '';
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const page = Math.max(1, Number(params.get('page')) || 1);

  // Search box is local state so typing stays snappy; the URL catches up
  // after the debounce.
  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');
  const [cityInput, setCityInput] = useState(params.get('city') ?? '');
  const search = useDebounce(searchInput.trim());
  const city = useDebounce(cityInput.trim());

  const update = (patch, { resetPage = true } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (resetPage) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('search') ?? '') !== search || (params.get('city') ?? '') !== city) update({ search, city });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, city]);

  const query = useMemo(
    () => ({
      page,
      limit: LIMIT,
      sort,
      ...(status && { status }),
      ...(category && { category }),
      ...(search && { search }),
      ...(city && { city }),
    }),
    [page, sort, status, category, search, city],
  );

  const { data, isLoading, isFetching, isError, refetch } = useProviders(query);
  const filtersActive = Boolean(status || category || search || city);

  const clearAll = () => {
    setSearchInput('');
    setCityInput('');
    setParams({}, { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        className="mb-2"
        title="Providers"
        description="Search, filter and review every application."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Providers' }]}
        actions={
          data && (
            <p className="text-sm text-muted" aria-live="polite">
              <span className="font-semibold text-ink">{data.pagination.total}</span> result
              {data.pagination.total === 1 ? '' : 's'}
            </p>
          )
        }
      />

      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 scrollbar-none sm:inline-flex">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => update({ status: t.value })}
            className={cn(
              'relative shrink-0 rounded-full px-4 py-2 text-sm transition-colors',
              status === t.value ? 'text-accent-ink' : 'text-muted hover:text-ink',
            )}
          >
            {status === t.value && (
              <motion.span
                layoutId="status-tab"
                className="absolute inset-0 rounded-full bg-accent"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative">
          <span className="sr-only">Search providers</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, phone or skill"
            className="field pl-10 pr-10"
            maxLength={100}
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2">
            {isFetching && !isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted" />
            ) : searchInput ? (
              <button
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </span>
        </label>
        <select
          value={category}
          onChange={(e) => update({ category: e.target.value })}
          className="field"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {meta?.categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <label className="relative">
          <span className="sr-only">Filter by city</span>
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder="City"
            className="field pl-10"
            maxLength={60}
          />
        </label>
        <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="field" aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <AnimatePresence>
        {filtersActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <button
              onClick={clearAll}
              className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
            >
              <X className="h-3.5 w-3.5" /> Clear all filters
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={cn('card overflow-hidden transition-opacity', isFetching && !isLoading && 'opacity-70')}>
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            title="Couldn't load providers."
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No one matches that."
            action={
              filtersActive && (
                <Button variant="secondary" onClick={clearAll}>
                  Clear filters
                </Button>
              )
            }
          >
            Try a different search or loosen the filters.
          </EmptyState>
        ) : (
          <>
            {/* Table on desktop */}
            <table className="hidden w-full text-left text-sm lg:table">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="px-6 py-4 font-medium">Provider</th>
                  <th className="hidden px-4 py-4 font-medium xl:table-cell">Services</th>
                  <th className="px-4 py-4 font-medium">Location</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="hidden px-4 py-4 font-medium xl:table-cell">Joined</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <motion.tbody
                key={JSON.stringify(query)}
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.03 } } }}
              >
                {data.items.map((p) => (
                  <motion.tr
                    key={p.id}
                    variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                    className="group border-b border-line last:border-0 hover:bg-sunken/50"
                  >
                    <td className="px-6 py-3.5">
                      <Link to={`/admin/providers/${p.id}`} className="flex items-center gap-3">
                        <Avatar providerId={p.id} photo={p.photo} name={p.fullName} size={38} />
                        <div className="min-w-0">
                          <p className="truncate font-medium group-hover:text-accent">{p.fullName}</p>
                          <p className="truncate text-xs text-muted">{p.email}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="hidden max-w-[220px] px-4 py-3.5 xl:table-cell">
                      <p className="truncate">
                        {p.categories.map(label).join(', ') || <span className="text-muted">—</span>}
                      </p>
                      {p.experienceYears !== undefined && (
                        <p className="text-xs text-muted">{p.experienceYears} yrs exp.</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">{p.location?.city || <span className="text-muted">—</span>}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="hidden px-4 py-3.5 text-muted xl:table-cell">{formatDate(p.createdAt)}</td>
                    <td className="pr-5">
                      <Link to={`/admin/providers/${p.id}`} aria-label={`Open ${p.fullName}`}>
                        <ArrowUpRight className="h-4 w-4 text-muted transition group-hover:text-accent" />
                      </Link>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>

            {/* Cards on mobile */}
            <ul className="divide-y divide-line lg:hidden">
              {data.items.map((p) => (
                <li key={p.id}>
                  <Link to={`/admin/providers/${p.id}`} className="flex items-center gap-3 p-4">
                    <Avatar providerId={p.id} photo={p.photo} name={p.fullName} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.fullName}</p>
                      <p className="truncate text-xs text-muted">
                        {p.categories.map(label).join(', ') || 'No category'} · {p.location?.city || 'No city'}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {data && data.items.length > 0 && (
        <Pagination
          page={data.pagination.page}
          pages={data.pagination.pages}
          total={data.pagination.total}
          limit={data.pagination.limit}
          onChange={(p) => {
            update({ page: String(p) }, { resetPage: false });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}
    </div>
  );
}
