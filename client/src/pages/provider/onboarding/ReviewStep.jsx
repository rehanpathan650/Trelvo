import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { AlertTriangle, ArrowLeft, PenLine, Send } from 'lucide-react';
import { toast } from 'sonner';

import Button from '../../../components/ui/Button';
import Avatar from '../../../components/ui/Avatar';
import { useSubmitApplication, useCategoryLabel } from '../../../hooks/queries';
import { errorMessage } from '../../../lib/api';

const STEP_FOR_KEY = {
  phone: 0,
  bio: 0,
  photo: 0,
  categories: 1,
  skills: 1,
  experience: 1,
  location: 2,
  'doc:id_proof': 3,
  'doc:address_proof': 3,
};

function Section({ title, step, goTo, readOnly, children }) {
  return (
    <div className="border-t border-line py-6 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between">
        <p className="eyebrow">{title}</p>
        {!readOnly && (
          <button
            type="button"
            onClick={() => goTo(step)}
            className="inline-flex items-center gap-1 text-xs text-muted transition hover:text-ink"
          >
            <PenLine className="h-3 w-3" /> Edit
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

// A little burst of paper confetti from the submit button. GSAP handles the
// physics-ish motion; the nodes clean themselves up.
function burst(origin) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !origin) return;
  const rect = origin.getBoundingClientRect();
  const colors = ['#3B4FD8', '#8A99FF', '#0E7490', '#34D399', '#0E1116'];
  for (let i = 0; i < 40; i++) {
    const el = document.createElement('span');
    Object.assign(el.style, {
      position: 'fixed',
      left: `${rect.left + rect.width / 2}px`,
      top: `${rect.top + rect.height / 2}px`,
      width: `${6 + Math.random() * 6}px`,
      height: `${8 + Math.random() * 8}px`,
      background: colors[i % colors.length],
      borderRadius: i % 3 === 0 ? '999px' : '2px',
      pointerEvents: 'none',
      zIndex: 100,
    });
    document.body.appendChild(el);
    gsap.to(el, {
      x: (Math.random() - 0.5) * 520,
      y: -(Math.random() * 320 + 120),
      rotate: Math.random() * 720 - 360,
      duration: 0.9,
      ease: 'power3.out',
    });
    gsap.to(el, {
      y: '+=420',
      opacity: 0,
      delay: 0.7,
      duration: 1.1,
      ease: 'power1.in',
      onComplete: () => el.remove(),
    });
  }
}

export default function ReviewStep({ provider, completion, readOnly, goTo, onBack }) {
  const submit = useSubmitApplication();
  const navigate = useNavigate();
  const btnRef = useRef(null);
  const [submitted, setSubmitted] = useState(false);
  const label = useCategoryLabel();
  const loc = provider.location ?? {};

  const canSubmit = completion.ready && ['draft', 'rejected'].includes(provider.status);

  const onSubmit = async () => {
    try {
      await submit.mutateAsync();
      burst(btnRef.current);
      setSubmitted(true);
      toast.success("Application submitted. We'll email you once it's reviewed.");
      setTimeout(() => navigate('/app'), 1400);
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't submit your application"));
    }
  };

  return (
    <div>
      {!completion.ready && (
        <div className="mb-8 rounded-lg border border-warn/30 bg-warn/5 p-5">
          <p className="flex items-center gap-2 font-medium text-warn">
            <AlertTriangle className="h-4 w-4" /> A few things are still missing
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {completion.missing.map((m) => (
              <li key={m.key}>
                <button
                  type="button"
                  onClick={() => goTo(STEP_FOR_KEY[m.key] ?? 0)}
                  className="rounded-full border border-warn/30 bg-surface px-3 py-1 text-xs transition hover:border-warn"
                >
                  {m.label} →
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Section title="About you" step={0} goTo={goTo} readOnly={readOnly}>
        <div className="flex items-start gap-4">
          <Avatar providerId={provider.id} photo={provider.photo} name={provider.fullName} size={64} />
          <div className="min-w-0">
            <p className="text-xl leading-tight">{provider.fullName}</p>
            {provider.headline && <p className="text-muted">{provider.headline}</p>}
            <p className="mt-1 text-sm text-muted">{provider.phone || 'No phone yet'}</p>
          </div>
        </div>
        {provider.bio && <p className="mt-4 whitespace-pre-line leading-relaxed text-ink/90">{provider.bio}</p>}
      </Section>

      <Section title="Services" step={1} goTo={goTo} readOnly={readOnly}>
        <div className="flex flex-wrap gap-2">
          {provider.categories.map((c) => (
            <span key={c} className="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent">
              {label(c)}
            </span>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {provider.skills.map((s) => (
            <span key={s} className="rounded-full bg-sunken px-2.5 py-1 text-xs">
              {s}
            </span>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          {provider.experienceYears ?? 0} years experience
          {provider.hourlyRate ? ` · from ₹${provider.hourlyRate}/hr` : ''}
        </p>
      </Section>

      <Section title="Location" step={2} goTo={goTo} readOnly={readOnly}>
        {loc.city ? (
          <p className="text-sm">
            {loc.addressLine}, {loc.city}, {loc.state} {loc.pincode}
            <span className="text-muted"> · serves within {loc.serviceRadiusKm} km</span>
          </p>
        ) : (
          <p className="text-sm text-muted">Not added yet</p>
        )}
      </Section>

      <Section title="Documents" step={3} goTo={goTo} readOnly={readOnly}>
        <p className="text-sm">
          {provider.documents.length} file{provider.documents.length === 1 ? '' : 's'} uploaded
        </p>
      </Section>

      <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        {provider.status === 'pending' ? (
          <p className="text-sm text-muted">Already submitted. Changes you make are visible to the reviewer.</p>
        ) : readOnly ? null : (
          <motion.div whileHover={canSubmit ? { scale: 1.02 } : {}}>
            <Button
              ref={btnRef}
              variant="primary"
              size="lg"
              disabled={!canSubmit || submitted}
              loading={submit.isPending}
              onClick={onSubmit}
              className="w-full sm:w-auto"
            >
              {submitted ? 'Submitted!' : provider.status === 'rejected' ? 'Resubmit application' : 'Submit for review'}
              <Send className="h-4 w-4" />
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
