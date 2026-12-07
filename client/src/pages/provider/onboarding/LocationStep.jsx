import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';

import { Input, Select } from '../../../components/ui/Field';
import { locationSchema, INDIAN_STATES } from './constants';
import { useStepSave } from './useStepSave';
import StepFooter from './StepFooter';

function RadiusSlider({ value, onChange, disabled }) {
  const pct = ((value - 1) / 99) * 100;
  // The rings in the little map grow with the radius.
  const ringScale = 0.35 + (value / 100) * 0.65;

  return (
    <div className="grid items-center gap-8 rounded-xl border border-line bg-sunken/40 p-6 sm:grid-cols-[1fr_180px]">
      <div>
        <div className="flex items-baseline justify-between">
          <p className="field-label">How far will you travel?</p>
          <p className="text-2xl">
            {value}
            <span className="ml-1 font-sans text-sm text-muted">km</span>
          </p>
        </div>
        <input
          type="range"
          min={1}
          max={100}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-line accent-[rgb(var(--accent))]"
          style={{
            background: `linear-gradient(to right, rgb(var(--accent)) ${pct}%, rgb(var(--line)) ${pct}%)`,
          }}
          aria-label="Service radius in kilometres"
        />
        <div className="mt-2 flex justify-between font-mono text-xs text-muted">
          <span>1 km</span>
          <span>50 km</span>
          <span>100 km</span>
        </div>
      </div>

      <div className="relative mx-auto flex aspect-square w-40 items-center justify-center" aria-hidden>
        {[1, 0.66, 0.33].map((s, i) => (
          <motion.span
            key={s}
            className="absolute rounded-full border border-accent/40 bg-accent/[0.06]"
            animate={{ width: `${s * 100 * ringScale}%`, height: `${s * 100 * ringScale}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 18, delay: i * 0.03 }}
          />
        ))}
        <motion.span
          className="absolute rounded-full border border-accent/30"
          animate={{ width: ['20%', '100%'], height: ['20%', '100%'], opacity: [0.8, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        />
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-ink shadow-lift">
          <MapPin className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

export default function LocationStep({ provider, readOnly, onNext, onBack }) {
  const loc = provider.location ?? {};
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      addressLine: loc.addressLine ?? '',
      city: loc.city ?? '',
      state: loc.state ?? '',
      pincode: loc.pincode ?? '',
      serviceRadiusKm: loc.serviceRadiusKm ?? 10,
    },
  });

  const { save, saving } = useStepSave({ setError, onNext });

  return (
    <form onSubmit={handleSubmit((values) => save({ location: values }))} noValidate>
      <fieldset disabled={readOnly} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          className="sm:col-span-2"
          label="Street address"
          autoComplete="street-address"
          placeholder="Flat / house no., street, area"
          hint="Only reviewers see your full address. Customers see your area."
          error={errors.addressLine?.message}
          {...register('addressLine')}
        />
        <Input
          label="City"
          autoComplete="address-level2"
          placeholder="Bengaluru"
          error={errors.city?.message}
          {...register('city')}
        />
        <Select label="State" autoComplete="address-level1" error={errors.state?.message} {...register('state')}>
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Input
          label="PIN code"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="560001"
          error={errors.pincode?.message}
          {...register('pincode')}
        />

        <div className="sm:col-span-2 mt-4">
          <Controller
            control={control}
            name="serviceRadiusKm"
            render={({ field }) => <RadiusSlider value={field.value} onChange={field.onChange} disabled={readOnly} />}
          />
        </div>
      </fieldset>

      <StepFooter onBack={onBack} loading={saving} readOnly={readOnly} onNext={onNext} />
    </form>
  );
}
