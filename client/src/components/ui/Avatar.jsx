import { useProtectedFile } from '../../hooks/useProtectedFile';
import { cn, initials } from '../../lib/utils';

const palette = ['bg-accent-soft text-accent', 'bg-info/15 text-info', 'bg-ink/10 text-ink'];

function hash(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export default function Avatar({ providerId, photo, name, size = 40, className }) {
  const { url, loading } = useProtectedFile(providerId, photo?._id);

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-full ring-1 ring-line',
        !url && palette[hash(name) % palette.length],
        className,
      )}
      style={{ width: size, height: size }}
    >
      {url ? (
        <img src={url} alt={name ? `${name}'s photo` : ''} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <span
          className={cn('flex h-full w-full items-center justify-center font-medium', loading && 'animate-pulse')}
          style={{ fontSize: size * 0.36 }}
        >
          {initials(name)}
        </span>
      )}
    </div>
  );
}
