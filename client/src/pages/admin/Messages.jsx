import { useState } from 'react';
import { Inbox } from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import { Card, EmptyState, Badge } from '../../components/ui/misc';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { useMessages } from '../../hooks/queries';
import { timeAgo } from '../../lib/utils';

const TOPICS = { providers: 'Applying', support: 'Account help', partnerships: 'Partnerships', other: 'Other' };

export default function Messages() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useMessages({ page, limit: 10 });

  return (
    <>
      <PageHeader
        title="Messages"
        description="Sent through the public contact form."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Messages' }]}
      />
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <Card>
          <EmptyState icon={Inbox} title="Inbox zero">
            New messages from the contact page will land here.
          </EmptyState>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.items.map((m) => (
            <Card as="li" key={m.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="font-medium">{m.name}</p>
                <a href={`mailto:${m.email}`} className="text-sm text-accent hover:underline">
                  {m.email}
                </a>
                <Badge tone="accent">{TOPICS[m.topic] ?? m.topic}</Badge>
                <span className="ml-auto text-sm text-muted">{timeAgo(m.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-muted">{m.message}</p>
            </Card>
          ))}
        </ul>
      )}
      {data?.pagination && data.pagination.pages > 1 && (
        <div className="mt-6">
          <Pagination {...data.pagination} onChange={setPage} />
        </div>
      )}
    </>
  );
}
