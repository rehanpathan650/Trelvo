import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AirVent,
  Bug,
  Check,
  Flower2,
  GraduationCap,
  Hammer,
  Minus,
  Paintbrush,
  Plus,
  Scissors,
  Sparkles,
  Sprout,
  Truck,
  WashingMachine,
  Wrench,
  Zap,
} from 'lucide-react';

import TagInput from '../../../components/ui/TagInput';
import { Input } from '../../../components/ui/Field';
import Skeleton from '../../../components/ui/Skeleton';
import { useMeta } from '../../../hooks/queries';
import { cn } from '../../../lib/utils';
import { servicesSchema, SKILL_SUGGESTIONS } from './constants';
import { useStepSave } from './useStepSave';
import StepFooter from './StepFooter';

const ICONS = {
  cleaning: Sparkles,
  plumbing: Wrench,
  electrical: Zap,
  carpentry: Hammer,
  painting: Paintbrush,
  appliance_repair: WashingMachine,
  ac_service: AirVent,
  pest_control: Bug,
  salon_women: Scissors,
  salon_men: Scissors,
  massage_spa: Flower2,
  home_tutoring: GraduationCap,
  packers_movers: Truck,
  gardening: Sprout,
};

function CategoryGrid({ value, onChange, error, disabled }) {
  const { data: meta, isLoading } = useMeta();
  const toggle = (v) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));
    else if (value.length < 5) onChange([...value, v]);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="field-label">Service categories</p>
        <span className="font-mono text-xs text-muted">{value.length}/5</span>
      </div>
      <motion.div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.025 } } }}
      >
        {meta.categories.map((c) => {
          const Icon = ICONS[c.value] ?? Sparkles;
          const selected = value.includes(c.value);
          const full = !selected && value.length >= 5;
          return (
            <motion.button
              key={c.value}
              type="button"
              disabled={disabled || full}
              onClick={() => toggle(c.value)}
              variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
              whileTap={{ scale: 0.96 }}
              aria-pressed={selected}
              className={cn(
                'group relative flex flex-col items-start gap-3 rounded-lg border p-4 text-left transition-colors',
                selected ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-surface hover:border-subtle',
                full && 'opacity-40',
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5 transition-colors',
                  selected ? 'text-accent' : 'text-muted group-hover:text-ink',
                )}
              />
              <span className="text-sm font-medium leading-tight">{c.label}</span>
              <AnimatePresence>
                {selected && (
                  <motion.span
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                    className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-ink"
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </motion.div>
      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
    </div>
  );
}

function YearsStepper({ value, onChange, error, disabled }) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 0;
  const set = (v) => onChange(Math.min(60, Math.max(0, v)));
  return (
    <div>
      <p className="field-label">Years of experience</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={disabled || n <= 0}
          onClick={() => set(n - 1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:bg-sunken disabled:opacity-40"
          aria-label="Decrease"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="relative h-14 w-20 overflow-hidden text-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={n}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute inset-0 flex items-center justify-center text-3xl"
            >
              {n}
            </motion.span>
          </AnimatePresence>
        </div>
        <button
          type="button"
          disabled={disabled || n >= 60}
          onClick={() => set(n + 1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:bg-sunken disabled:opacity-40"
          aria-label="Increase"
        >
          <Plus className="h-4 w-4" />
        </button>
        <span className="text-sm text-muted">{n === 1 ? 'year' : 'years'}</span>
      </div>
      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
    </div>
  );
}

export default function ServicesStep({ provider, readOnly, onNext, onBack }) {
  const {
    control,
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(servicesSchema),
    defaultValues: {
      categories: provider.categories ?? [],
      skills: provider.skills ?? [],
      experienceYears: provider.experienceYears ?? 0,
      hourlyRate: provider.hourlyRate ?? '',
    },
  });

  const { save, saving } = useStepSave({ setError, onNext });
  const categories = watch('categories');
  const suggestions = [...new Set(categories.flatMap((c) => SKILL_SUGGESTIONS[c] ?? []))];

  return (
    <form onSubmit={handleSubmit(save)} noValidate>
      <fieldset disabled={readOnly} className="space-y-10">
        <Controller
          control={control}
          name="categories"
          render={({ field, fieldState }) => (
            <CategoryGrid
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              disabled={readOnly}
            />
          )}
        />

        <Controller
          control={control}
          name="skills"
          render={({ field, fieldState }) => (
            <TagInput
              label="Skills"
              hint="Press Enter after each one. Be specific, customers search for these."
              placeholder="e.g. Geyser installation"
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              suggestions={readOnly ? [] : suggestions}
            />
          )}
        />

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          <Controller
            control={control}
            name="experienceYears"
            render={({ field, fieldState }) => (
              <YearsStepper
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                disabled={readOnly}
              />
            )}
          />
          <Input
            label="Hourly rate (optional)"
            type="number"
            inputMode="numeric"
            prefix="₹"
            placeholder="400"
            hint="A rough starting rate. You can quote per job later."
            error={errors.hourlyRate?.message}
            {...register('hourlyRate')}
          />
        </div>
      </fieldset>

      <StepFooter onBack={onBack} loading={saving} readOnly={readOnly} onNext={onNext} />
    </form>
  );
}
