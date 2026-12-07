import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, FileImage, FileText, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import FileDrop from '../../../components/ui/FileDrop';
import Skeleton from '../../../components/ui/Skeleton';
import DocumentViewer from '../../../components/DocumentViewer';
import { useMeta, useUploadDocument, useDeleteDocument } from '../../../hooks/queries';
import { errorMessage } from '../../../lib/api';
import { formatBytes, timeAgo, cn } from '../../../lib/utils';
import StepFooter from './StepFooter';

const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';

function DocRow({ doc, onView, onDelete, deleting, readOnly }) {
  const Icon = doc.mimeType === 'application/pdf' ? FileText : FileImage;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 30 }}
      className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{doc.originalName}</p>
        <p className="text-xs text-muted">
          {formatBytes(doc.size)} · {timeAgo(doc.uploadedAt)}
        </p>
      </div>
      <button
        type="button"
        onClick={onView}
        className="rounded-full p-2 text-muted transition hover:bg-sunken hover:text-ink"
        aria-label="View"
      >
        <Eye className="h-4 w-4" />
      </button>
      {!readOnly && (
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="rounded-full p-2 text-muted transition hover:bg-bad/10 hover:text-bad disabled:opacity-40"
          aria-label="Remove"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </motion.li>
  );
}

function KindCard({ kind, docs, readOnly, maxMb, onView }) {
  const upload = useUploadDocument();
  const remove = useDeleteDocument();
  const [progress, setProgress] = useState(null);
  const single = kind.value === 'id_proof' || kind.value === 'address_proof';
  const done = docs.length > 0;

  const onFile = async (file) => {
    setProgress(0);
    try {
      await upload.mutateAsync({ file, kind: kind.value, onProgress: setProgress });
      toast.success(`${kind.label} uploaded`);
    } catch (err) {
      toast.error(errorMessage(err, 'Upload failed'));
    } finally {
      setProgress(null);
    }
  };

  const onDelete = async (doc) => {
    try {
      await remove.mutateAsync(doc._id);
      toast.success('Removed');
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't remove that file"));
    }
  };

  return (
    <div className={cn('rounded-xl border p-5 transition-colors', done ? 'border-ok/30 bg-ok/[0.03]' : 'border-line')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {kind.label}
            {kind.required ? (
              <span className="ml-1 text-accent">*</span>
            ) : (
              <span className="ml-2 text-xs text-muted">optional</span>
            )}
          </p>
          <p className="mt-0.5 text-sm text-muted">{kind.hint}</p>
        </div>
        <AnimatePresence>
          {done && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ok text-white"
            >
              <ShieldCheck className="h-4 w-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <ul className="mt-4 space-y-2">
        <AnimatePresence initial={false}>
          {docs.map((d) => (
            <DocRow
              key={d._id}
              doc={d}
              readOnly={readOnly}
              deleting={remove.isPending}
              onView={() => onView(d, kind.label)}
              onDelete={() => onDelete(d)}
            />
          ))}
        </AnimatePresence>
      </ul>

      {!readOnly && (
        <div className={cn(docs.length && 'mt-3')}>
          <FileDrop
            compact
            accept={ACCEPT}
            maxMb={maxMb}
            onFile={onFile}
            progress={progress}
            label={done && single ? 'Replace file' : 'Upload file'}
            hint={`PDF, JPG, PNG or WEBP · up to ${maxMb} MB`}
          />
        </div>
      )}
    </div>
  );
}

export default function DocumentsStep({ provider, readOnly, onNext, onBack }) {
  const { data: meta, isLoading } = useMeta();
  const [viewing, setViewing] = useState(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-48 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-start gap-3 rounded-lg bg-sunken/60 p-4 text-sm text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-info" />
        <p>
          Your documents are stored privately and only our verification team can open them. Make sure all four corners
          are visible and the text is readable.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {meta.documentKinds.map((kind) => (
          <KindCard
            key={kind.value}
            kind={kind}
            provider={provider}
            docs={provider.documents.filter((d) => d.kind === kind.value)}
            readOnly={readOnly}
            maxMb={meta.maxFileSizeMb}
            onView={(file, title) => setViewing({ file, title })}
          />
        ))}
      </div>

      <DocumentViewer
        providerId={provider.id}
        file={viewing?.file}
        title={viewing?.title}
        onClose={() => setViewing(null)}
      />

      <StepFooter onBack={onBack} readOnly={readOnly} type="button" nextLabel="Continue" onNext={onNext} />
    </div>
  );
}
