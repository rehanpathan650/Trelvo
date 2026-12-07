import { cn } from '../../lib/utils';

export default function Skeleton({ className }) {
  return (
    <div className={cn('relative overflow-hidden rounded-lg bg-sunken', className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-surface/60 to-transparent" />
    </div>
  );
}
