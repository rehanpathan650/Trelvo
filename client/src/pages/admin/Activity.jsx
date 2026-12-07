import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity as ActivityIcon } from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import { Card, EmptyState, Badge } from '../../components/ui/misc';
import { Select } from '../../components/ui/Field';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { Table, THead, Th, TBody, Tr, Td } from '../../components/ui/Table';
import { useActivity } from '../../hooks/queries';
import { formatDate } from '../../lib/utils';

const ACTIONS = {
  'auth.login': { label: 'Signed in', tone: 'neutral' },
  'auth.logout_all': { label: 'Signed out everywhere', tone: 'neutral' },
  'application.viewed': { label: 'Viewed application', tone: 'info' },
  'application.approved': { label: 'Approved', tone: 'ok' },
  'application.rejected': { label: 'Requested changes', tone: 'bad' },
  'document.viewed': { label: 'Opened document', tone: 'info' },
  'security.password_changed': { label: 'Changed password', tone: 'warn' },
  'security.2fa_enabled': { label: 'Turned on 2FA', tone: 'accent' },
  'security.2fa_disabled': { label: 'Turned off 2FA', tone: 'warn' },
  'security.session_revoked': { label: 'Revoked a session', tone: 'neutral' },
};

export default function Activity() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const { data, isLoading } = useActivity({ page, limit: 20, action: action || undefined });

  return (
    <>
      <PageHeader
        title="Activity log"
        description="Every review decision, document view and security change made by an admin. Entries can't be edited."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Activity log' }]}
      />
      <Card>
        <div className="border-b border-line p-4 sm:px-6">
          <Select
            label="Filter by action"
            className="max-w-xs"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All actions</option>
            {Object.entries(ACTIONS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <EmptyState icon={ActivityIcon} title="Nothing logged yet">
            Admin actions will show up here as they happen.
          </EmptyState>
        ) : (
          <Table caption="Admin activity">
            <THead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Details</Th>
                <Th>IP</Th>
              </tr>
            </THead>
            <TBody>
              {data.items.map((item) => {
                const meta = ACTIONS[item.action] ?? { label: item.action, tone: 'neutral' };
                return (
                  <Tr key={item.id}>
                    <Td className="whitespace-nowrap text-muted">
                      {formatDate(item.at, { hour: '2-digit', minute: '2-digit' })}
                    </Td>
                    <Td className="whitespace-nowrap">{item.actorEmail ?? 'Unknown'}</Td>
                    <Td>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </Td>
                    <Td className="max-w-xs truncate">
                      {item.targetType === 'provider' && item.targetId ? (
                        <Link to={`/admin/providers/${item.targetId}`} className="link">
                          {item.summary || 'Open application'}
                        </Link>
                      ) : (
                        <span className="text-muted">{item.summary || '—'}</span>
                      )}
                    </Td>
                    <Td className="font-mono text-xs text-muted">{item.ip}</Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
        {data?.pagination && data.pagination.pages > 1 && (
          <div className="border-t border-line p-4 sm:px-6">
            <Pagination {...data.pagination} onChange={setPage} />
          </div>
        )}
      </Card>
    </>
  );
}
