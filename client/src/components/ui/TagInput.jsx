import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { FieldShell } from './Field';
import { cn } from '../../lib/utils';

export default function TagInput({
  label,
  hint,
  error,
  value = [],
  onChange,
  max = 15,
  maxLength = 40,
  suggestions = [],
  placeholder,
}) {
  const id = useId();
  const [draft, setDraft] = useState('');

  const add = (raw) => {
    const tag = raw.trim().replace(/\s+/g, ' ').slice(0, maxLength);
    if (!tag || value.length >= max) return;
    if (value.some((v) => v.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
    setDraft('');
  };

  const remove = (tag) => onChange(value.filter((v) => v !== tag));

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      remove(value[value.length - 1]);
    }
  };

  const unusedSuggestions = suggestions
    .filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()))
    .slice(0, 8);

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      aside={
        <span className="font-mono text-xs text-muted">
          {value.length}/{max}
        </span>
      }
    >
      {/* Clicking the padding focuses the input; keyboard users tab straight to the input itself. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className={cn(
          'field flex min-h-[48px] flex-wrap items-center gap-1.5 !py-2 focus-within:border-accent focus-within:shadow-ring',
          error && 'border-bad/60',
        )}
        onClick={() => document.getElementById(id)?.focus()}
      >
        <AnimatePresence initial={false}>
          {value.map((tag) => (
            <motion.span
              key={tag}
              layout
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="inline-flex items-center gap-1 rounded-full bg-ink py-1 pl-3 pr-1.5 text-sm text-paper"
            >
              {tag}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(tag);
                }}
                className="rounded-full p-0.5 opacity-60 transition hover:bg-paper/20 hover:opacity-100"
                aria-label={`Remove ${tag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => draft && add(draft)}
          placeholder={value.length ? '' : placeholder}
          disabled={value.length >= max}
          className="min-w-[140px] flex-1 bg-transparent py-1 text-base outline-none placeholder:text-muted/70"
          maxLength={maxLength}
        />
      </div>
      {unusedSuggestions.length > 0 && value.length < max && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {unusedSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="rounded-full border border-dashed border-line px-2.5 py-1 text-xs text-muted transition hover:border-accent hover:text-accent"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </FieldShell>
  );
}
