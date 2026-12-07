import { useId, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '../../lib/utils';

// Client-side checks are only for faster feedback; the server re-checks
// everything, including the actual file bytes.
export default function FileDrop({
  accept,
  maxMb = 5,
  onFile,
  disabled,
  progress,
  label = 'Drop a file here',
  hint,
  compact,
}) {
  const inputRef = useRef(null);
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const allowed = accept.split(',').map((s) => s.trim());
  const uploading = typeof progress === 'number';
  const pct = uploading ? Math.round(progress * 100) : 0;

  const handle = (file) => {
    if (!file) return;
    setError('');
    if (!allowed.includes(file.type)) return setError("That file type isn't supported.");
    if (file.size > maxMb * 1024 * 1024) return setError(`That file is over ${maxMb} MB.`);
    onFile(file);
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handle(e.dataTransfer.files?.[0]);
        }}
        aria-describedby={error ? `${id}-err` : undefined}
        className={cn(
          'relative flex w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed text-center transition-colors',
          compact ? 'px-4 py-5' : 'px-6 py-8',
          dragging ? 'border-accent bg-accent-soft' : 'border-line bg-sunken/50 hover:border-subtle hover:bg-sunken',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-muted shadow-xs">
          <UploadCloud className="h-5 w-5" aria-hidden />
        </span>
        <span className="mt-3 text-sm font-medium">{uploading ? `Uploading… ${pct}%` : label}</span>
        <span className="mt-0.5 text-xs text-muted">{hint ?? `or click to browse, up to ${maxMb} MB`}</span>

        {uploading && (
          <span
            className="absolute inset-x-0 bottom-0 h-1 bg-line"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Upload progress"
          >
            <span className="block h-full bg-accent transition-[width] duration-150" style={{ width: `${pct}%` }} />
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        tabIndex={-1}
        onChange={(e) => {
          handle(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
