import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import { cn } from '../../lib/utils';

export function Breadcrumbs({ items }) {
  if (!items?.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-1">
              {last || !item.to ? (
                <span aria-current={last ? 'page' : undefined} className={cn(last && 'text-ink')}>
                  {item.label}
                </span>
              ) : (
                <Link to={item.to} className="rounded hover:text-ink">
                  {item.label}
                </Link>
              )}
              {!last && <ChevronRight className="h-3.5 w-3.5 text-subtle" aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Trelvo` : 'Trelvo';
  }, [title]);
}

export default function PageHeader({ title, description, breadcrumbs, actions, className }) {
  useDocumentTitle(title);
  return (
    <header className={cn('mb-8', className)}>
      <Breadcrumbs items={breadcrumbs} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
