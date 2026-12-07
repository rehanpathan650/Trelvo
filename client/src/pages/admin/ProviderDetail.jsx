import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Briefcase,
  Check,
  Eye,
  FileImage,
  FileText,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  X,
} from 'lucide-react';

import Avatar from '../../components/ui/Avatar';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { Textarea } from '../../components/ui/Field';
import { EmptyState, ProgressRing } from '../../components/ui/misc';
import DocumentViewer from '../../components/DocumentViewer';
import { stagger } from '../../components/motion';
import { useProvider, useReviewProvider, useMeta, useCategoryLabel } from '../../hooks/queries';
import { errorMessage } from '../../lib/api';
import { cn, formatBytes, formatDate, timeAgo } from '../../lib/utils';
import { Breadcrumbs, useDocumentTitle } from '../../components/layout/PageHeader';

const QUICK_REASONS = [
  'ID proof is blurry or cut off. Please upload a clearer scan showing all four corners.',
  'Address proof is older than three months. Please upload a recent one.',
  'Name on the documents does not match the name on your profile.',
  'Profile photo must clearly show your face.',
];

const rejectSchema = z.object({
  remarks: z.string().trim().min(10, 'Give the provider a bit more detail (10+ characters)').max(500),
});

function RejectModal({ open, onClose, onConfirm, loading }) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(rejectSchema), defaultValues: { remarks: '' } });

  const close = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Send back for changes"
      description="The provider sees this note exactly as you write it, so be specific and kind."
    >
      <form onSubmit={handleSubmit(async ({ remarks }) => (await onConfirm(remarks)) && reset())} noValidate>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setValue('remarks', r, { shouldValidate: true })}
              className="rounded-full border border-line px-3 py-1 text-left text-xs text-muted transition hover:border-ink/30 hover:text-ink"
            >
              {r.split('.')[0]}
            </button>
          ))}
        </div>
        <Textarea
          label="Rejection remarks"
          placeholder="What needs to change before you can approve them?"
          maxLength={500}
          value={watch('remarks')}
          error={errors.remarks?.message}
          {...register('remarks')}
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            <X className="h-4 w-4" /> Reject application
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ApproveModal({ open, onClose, onConfirm, loading, name }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={`Approve ${name.split(' ')[0]}?`}
      description="Their profile goes live and they get an email. This can't be undone from here."
    >
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="success" loading={loading} onClick={onConfirm}>
          <Check className="h-4 w-4" /> Approve
        </Button>
      </div>
    </Modal>
  );
}

function InfoRow({ icon: Icon, children }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export default function ProviderDetail() {
  const { id } = useParams();
  const { data, isLoading, isError, error } = useProvider(id);
  useDocumentTitle(data?.provider?.fullName ?? 'Provider');
  const review = useReviewProvider(id);
  const { data: meta } = useMeta();
  const label = useCategoryLabel();
  const [viewing, setViewing] = useState(null);
  const [modal, setModal] = useState(null);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-48 rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    const notFound = error?.response?.status === 404 || error?.response?.status === 400;
    return (
      <EmptyState
        icon={ShieldAlert}
        title={notFound ? 'Provider not found.' : "Couldn't load this provider."}
        action={
          <Button to="/admin/providers" variant="secondary">
            Back to providers
          </Button>
        }
      />
    );
  }

  const { provider, completion } = data;
  const loc = provider.location ?? {};
  const kindLabel = (k) => meta?.documentKinds.find((d) => d.value === k)?.label ?? k;
  const isPending = provider.status === 'pending';

  const decide = async (status, remarks) => {
    try {
      await review.mutateAsync({ status, ...(remarks && { remarks }) });
      toast.success(status === 'approved' ? `${provider.fullName} is approved` : 'Sent back with your notes');
      setModal(null);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'Could not update the application'));
      return false;
    }
  };

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="space-y-6 pb-28">
      <motion.div variants={stagger.item}>
        <Breadcrumbs
          items={[
            { label: 'Dashboard', to: '/admin' },
            { label: 'Providers', to: '/admin/providers' },
            { label: provider.fullName },
          ]}
        />
      </motion.div>

      {/* Header */}
      <motion.section variants={stagger.item} className="card relative overflow-hidden p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar providerId={provider.id} photo={provider.photo} name={provider.fullName} size={96} />
          <div className="min-w-0 flex-1">
            <StatusBadge status={provider.status} />
            <h1 className="mt-3 text-2xl leading-tight sm:text-3xl">{provider.fullName}</h1>
            <p className="mt-1 text-muted">{provider.headline || 'No headline'}</p>
          </div>
          <ProgressRing value={completion.percent} size={92} stroke={7} className="shrink-0">
            <div className="text-center">
              <p className="text-lg leading-none">{completion.percent}%</p>
              <p className="text-xs text-muted">complete</p>
            </div>
          </ProgressRing>
        </div>

        {provider.status === 'rejected' && provider.rejectionReason && (
          <div className="relative mt-6 rounded-lg border border-bad/20 bg-bad/5 p-4 text-sm">
            <p className="eyebrow !text-bad">Rejection note</p>
            <p className="mt-1.5">{provider.rejectionReason}</p>
          </div>
        )}
        {isPending && !completion.ready && (
          <div className="relative mt-6 rounded-lg border border-warn/25 bg-warn/5 p-4 text-sm">
            <p className="font-medium text-warn">Heads up: this profile is missing</p>
            <p className="mt-1 text-muted">{completion.missing.map((m) => m.label).join(', ')}</p>
          </div>
        )}
      </motion.section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* About */}
          <motion.section variants={stagger.item} className="card p-6">
            <h2 className="text-lg">About</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">
              {provider.bio || <span className="text-muted">No bio provided.</span>}
            </p>

            <div className="mt-6 border-t border-line pt-5">
              <p className="eyebrow mb-3">Services</p>
              <div className="flex flex-wrap gap-2">
                {provider.categories.length ? (
                  provider.categories.map((c) => (
                    <span key={c} className="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent">
                      {label(c)}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted">None selected</span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {provider.skills.map((s) => (
                  <span key={s} className="rounded-full bg-sunken px-2.5 py-1 text-xs">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </motion.section>

          {/* Documents */}
          <motion.section variants={stagger.item} className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg">Documents</h2>
              <span className="font-mono text-xs text-muted">{provider.documents.length} files</span>
            </div>
            {provider.documents.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No documents uploaded.</p>
            ) : (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {provider.documents.map((d) => {
                  const Icon = d.mimeType === 'application/pdf' ? FileText : FileImage;
                  return (
                    <li key={d._id}>
                      <button
                        onClick={() => setViewing({ file: d, title: kindLabel(d.kind) })}
                        className="group flex w-full items-center gap-3 rounded-lg border border-line p-3 text-left transition hover:border-ink/30 hover:bg-sunken/50"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted transition group-hover:bg-accent group-hover:text-accent-ink">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{kindLabel(d.kind)}</span>
                          <span className="block truncate text-xs text-muted">
                            {d.originalName} · {formatBytes(d.size)}
                          </span>
                        </span>
                        <Eye className="h-4 w-4 text-muted" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.section>
        </div>

        <div className="space-y-6">
          {/* Contact */}
          <motion.section variants={stagger.item} className="card space-y-4 p-6">
            <h2 className="text-lg">Details</h2>
            <InfoRow icon={Mail}>
              <a href={`mailto:${provider.email}`} className="link">
                {provider.email}
              </a>
            </InfoRow>
            <InfoRow icon={Phone}>{provider.phone || <span className="text-muted">No phone</span>}</InfoRow>
            <InfoRow icon={MapPin}>
              {loc.city ? (
                <>
                  {loc.addressLine}
                  <br />
                  {loc.city}, {loc.state} {loc.pincode}
                  <span className="block text-xs text-muted">Serves within {loc.serviceRadiusKm} km</span>
                </>
              ) : (
                <span className="text-muted">No location</span>
              )}
            </InfoRow>
            <InfoRow icon={Briefcase}>{provider.experienceYears ?? '—'} years experience</InfoRow>
            {provider.hourlyRate ? <InfoRow icon={IndianRupee}>From ₹{provider.hourlyRate}/hr</InfoRow> : null}
          </motion.section>

          {/* History */}
          <motion.section variants={stagger.item} className="card p-6">
            <h2 className="text-lg">History</h2>
            <ol className="relative mt-5 space-y-5 border-l border-line pl-5">
              {[...provider.history].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span
                    className={cn(
                      'absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-surface',
                      { draft: 'bg-muted', pending: 'bg-info', approved: 'bg-ok', rejected: 'bg-bad' }[h.status],
                    )}
                  />
                  <p className="text-sm font-medium capitalize">{h.status === 'pending' ? 'Submitted' : h.status}</p>
                  {h.note && <p className="mt-0.5 text-xs text-muted">{h.note}</p>}
                  <p className="mt-0.5 text-xs text-muted">
                    {timeAgo(h.at)}
                    {h.by?.name && ` · ${h.by.role === 'admin' ? h.by.name : 'provider'}`}
                  </p>
                </li>
              ))}
            </ol>
            {provider.reviewedAt && (
              <p className="mt-5 border-t border-line pt-4 text-xs text-muted">
                Last reviewed {formatDate(provider.reviewedAt)} by {provider.reviewedBy?.name ?? 'an admin'}
              </p>
            )}
          </motion.section>
        </div>
      </div>

      {/* Sticky decision bar */}
      {isPending && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 26 }}
          className="fixed inset-x-0 bottom-4 z-30 px-4 lg:left-72"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-full border border-line bg-surface/90 py-2 pl-6 pr-2 shadow-lift backdrop-blur-xl">
            <p className="hidden text-sm text-muted sm:block">Submitted {timeAgo(provider.submittedAt)}. Your call.</p>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button variant="secondary" className="flex-1 sm:flex-none" onClick={() => setModal('reject')}>
                <X className="h-4 w-4" /> Reject
              </Button>
              <Button variant="success" className="flex-1 sm:flex-none" onClick={() => setModal('approve')}>
                <Check className="h-4 w-4" /> Approve
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      <DocumentViewer
        providerId={provider.id}
        file={viewing?.file}
        title={viewing?.title}
        onClose={() => setViewing(null)}
      />
      <ApproveModal
        open={modal === 'approve'}
        name={provider.fullName}
        loading={review.isPending}
        onClose={() => setModal(null)}
        onConfirm={() => decide('approved')}
      />
      <RejectModal
        open={modal === 'reject'}
        loading={review.isPending}
        onClose={() => setModal(null)}
        onConfirm={(remarks) => decide('rejected', remarks)}
      />
    </motion.div>
  );
}
