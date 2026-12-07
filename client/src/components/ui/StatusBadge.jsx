import { STATUS_META } from '../../lib/utils';
import { Badge } from './misc';

const toneMap = { muted: 'neutral', info: 'info', warn: 'warn', ok: 'ok', bad: 'bad' };

export default function StatusBadge({ status, className }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  return (
    <Badge tone={toneMap[meta.tone]} dot className={className}>
      {meta.label}
    </Badge>
  );
}
