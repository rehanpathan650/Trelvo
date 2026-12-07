import { cn } from '../../lib/utils';

// Plain semantic table with consistent spacing. On narrow screens it scrolls
// horizontally inside its card instead of squashing columns.
export function Table({ children, className, caption }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full min-w-[640px] border-collapse text-left text-sm', className)}>
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

export const THead = ({ children }) => (
  <thead className="border-b border-line bg-sunken/60 text-xs font-medium text-muted">{children}</thead>
);
export const Th = ({ children, className }) => (
  <th
    scope="col"
    className={cn('whitespace-nowrap px-4 py-3 font-medium first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6', className)}
  >
    {children}
  </th>
);
export const TBody = ({ children }) => <tbody className="divide-y divide-line">{children}</tbody>;
export const Tr = ({ children, className, ...props }) => (
  <tr className={cn('transition-colors hover:bg-sunken/50', className)} {...props}>
    {children}
  </tr>
);
export const Td = ({ children, className }) => (
  <td className={cn('px-4 py-3.5 align-middle first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6', className)}>
    {children}
  </td>
);
