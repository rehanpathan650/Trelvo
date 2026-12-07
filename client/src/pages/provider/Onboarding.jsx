import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Lock } from 'lucide-react';

import Skeleton from '../../components/ui/Skeleton';
import StatusBadge from '../../components/ui/StatusBadge';
import { useMyProfile } from '../../hooks/queries';
import { cn } from '../../lib/utils';
import { STEPS } from './onboarding/constants';
import BasicsStep from './onboarding/BasicsStep';
import ServicesStep from './onboarding/ServicesStep';
import LocationStep from './onboarding/LocationStep';
import DocumentsStep from './onboarding/DocumentsStep';
import ReviewStep from './onboarding/ReviewStep';
import PageHeader from '../../components/layout/PageHeader';

const STEP_COMPONENTS = [BasicsStep, ServicesStep, LocationStep, DocumentsStep, ReviewStep];

// Which checklist keys belong to which step, so the rail can show ticks.
const STEP_KEYS = [
  ['phone', 'bio', 'photo'],
  ['categories', 'skills', 'experience'],
  ['location'],
  ['doc:id_proof', 'doc:address_proof'],
  [],
];

function StepRail({ current, onSelect, completion }) {
  const missing = new Set(completion.missing.map((m) => m.key));
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1 scrollbar-none lg:flex-col lg:gap-1 lg:overflow-visible">
      {STEPS.map((s, i) => {
        const active = i === current;
        const done = STEP_KEYS[i].length > 0 && STEP_KEYS[i].every((k) => !missing.has(k));
        return (
          <li key={s.key} className="shrink-0">
            <button
              onClick={() => onSelect(i)}
              className={cn(
                'relative flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors',
                active ? 'text-ink' : 'text-muted hover:text-ink',
              )}
              aria-current={active ? 'step' : undefined}
            >
              {active && (
                <motion.span
                  layoutId="step-active"
                  className="absolute inset-0 rounded-lg bg-surface shadow-soft ring-1 ring-line"
                  transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
              )}
              <span
                className={cn(
                  'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs transition-colors',
                  done ? 'border-ok bg-ok text-white' : active ? 'border-accent bg-accent text-accent-ink' : 'border-line',
                )}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="relative hidden sm:block">
                <span className="block text-sm font-medium">{s.title}</span>
                <span className="hidden text-xs text-muted lg:block">{s.blurb}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function Onboarding() {
  const { data, isLoading } = useMyProfile();
  const [params, setParams] = useSearchParams();
  const initial = Math.min(Math.max(Number(params.get('step')) || 0, 0), STEPS.length - 1);
  const [step, setStep] = useState(initial);
  const [direction, setDirection] = useState(1);
  const topRef = useRef(null);

  useEffect(() => {
    setParams(step ? { step: String(step) } : {}, { replace: true });
  }, [step, setParams]);

  const go = (next) => {
    if (next === step || next < 0 || next >= STEPS.length) return;
    setDirection(next > step ? 1 : -1);
    setStep(next);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-[560px] rounded-xl" />
      </div>
    );
  }

  const { provider, completion } = data;
  const readOnly = !provider.isEditable;
  const Current = STEP_COMPONENTS[step];

  return (
    <div ref={topRef} className="scroll-mt-24">
      <PageHeader
        title={STEPS[step].title}
        description={`Step ${step + 1} of ${STEPS.length}`}
        breadcrumbs={[{ label: 'Overview', to: '/app' }, { label: 'Profile' }]}
        actions={<StatusBadge status={provider.status} />}
      />

      {readOnly && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-ok/25 bg-ok/5 px-5 py-4 text-sm">
          <Lock className="h-4 w-4 text-ok" />
          Your profile has been approved and is locked. Reach out to support if anything needs updating.
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <StepRail current={step} onSelect={go} completion={completion} />
          <div className="mt-6 hidden rounded-lg border border-line p-4 lg:block">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Profile</span>
              <span className="font-mono">{completion.percent}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken">
              <motion.div
                className="h-full rounded-full bg-accent"
                animate={{ width: `${completion.percent}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
            </div>
          </div>
        </aside>

        <div className="card relative overflow-hidden p-6 sm:p-9">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              variants={{
                enter: (d) => ({ opacity: 0, x: d * 40, filter: 'blur(4px)' }),
                center: { opacity: 1, x: 0, filter: 'blur(0px)' },
                exit: (d) => ({ opacity: 0, x: d * -40, filter: 'blur(4px)' }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <Current
                provider={provider}
                completion={completion}
                readOnly={readOnly}
                onNext={() => go(step + 1)}
                onBack={() => go(step - 1)}
                goTo={go}
                isFirst={step === 0}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
