import { Download, FileWarning, Loader2 } from 'lucide-react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import { useProtectedFile } from '../hooks/useProtectedFile';
import { formatBytes, formatDate } from '../lib/utils';

export default function DocumentViewer({ providerId, file, title, onClose }) {
  const open = Boolean(file);
  const loaded = useProtectedFile(open ? providerId : null, file?._id);
  // While closing, the hook still holds the last URL for one render after
  // file is gone. Only use it while a file is open.
  const url = open ? loaded.url : null;
  const { loading, error } = loaded;
  const isPdf = file?.mimeType === 'application/pdf';

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      description={file && `${file.originalName} · ${formatBytes(file.size)} · uploaded ${formatDate(file.uploadedAt)}`}
    >
      <div className="relative flex min-h-[50vh] items-center justify-center overflow-hidden rounded-lg bg-sunken">
        {loading && <Loader2 className="h-6 w-6 animate-spin text-muted" />}
        {error && (
          <div className="flex flex-col items-center gap-2 text-sm text-muted">
            <FileWarning className="h-6 w-6" />
            Couldn't load this file.
          </div>
        )}
        {url && !isPdf && <img src={url} alt={file?.originalName} className="max-h-[70vh] w-auto object-contain" />}
        {url && isPdf && (
          // No sandbox attribute: Chrome refuses to run its PDF viewer inside
          // sandboxed frames. The blob only ever holds bytes the server already
          // verified start with %PDF-.
          <iframe src={url} title={file?.originalName} className="h-[70vh] w-full" />
        )}
      </div>
      {url && (
        <div className="mt-5 flex justify-end">
          <Button href={url} download={file?.originalName} variant="secondary" size="sm">
            <Download className="h-4 w-4" /> Download
          </Button>
        </div>
      )}
    </Modal>
  );
}
