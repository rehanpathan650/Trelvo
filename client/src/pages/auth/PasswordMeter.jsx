import { cn } from '../../lib/utils';
import { passwordScore } from './schemas';

const LABELS = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'];
const COLORS = ['bg-bad', 'bg-bad', 'bg-warn', 'bg-ok', 'bg-ok'];

export default function PasswordMeter({ value }) {
  if (!value) return null;
  const score = passwordScore(value);
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn('h-1 flex-1 rounded-full transition-colors', i < score ? COLORS[score] : 'bg-line')}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">Password strength: {LABELS[score]}</p>
    </div>
  );
}
