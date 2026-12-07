import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Camera } from 'lucide-react';
import { toast } from 'sonner';

import { Input, Textarea } from '../../../components/ui/Field';
import FileDrop from '../../../components/ui/FileDrop';
import Avatar from '../../../components/ui/Avatar';
import { useUploadPhoto, useMeta } from '../../../hooks/queries';
import { errorMessage } from '../../../lib/api';
import { basicsSchema } from './constants';
import { useStepSave } from './useStepSave';
import StepFooter from './StepFooter';

function PhotoPicker({ provider, readOnly }) {
  const upload = useUploadPhoto();
  const { data: meta } = useMeta();
  const [progress, setProgress] = useState(null);

  const onFile = async (file) => {
    setProgress(0);
    try {
      await upload.mutateAsync({ file, onProgress: setProgress });
      toast.success('Photo updated');
    } catch (err) {
      toast.error(errorMessage(err, 'Upload failed'));
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <motion.div
        key={provider.photo?._id ?? 'none'}
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="relative self-start"
      >
        <Avatar providerId={provider.id} photo={provider.photo} name={provider.fullName} size={112} />
        <span className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border-4 border-surface bg-accent text-accent-ink">
          <Camera className="h-3.5 w-3.5" />
        </span>
      </motion.div>
      <div className="flex-1">
        <p className="field-label">Profile photo</p>
        <p className="mb-3 text-sm text-muted">A clear, friendly photo of your face. Customers see this first.</p>
        {!readOnly && (
          <FileDrop
            compact
            accept="image/jpeg,image/png,image/webp"
            maxMb={meta?.maxFileSizeMb ?? 5}
            onFile={onFile}
            progress={progress}
            label={provider.photo ? 'Replace photo' : 'Upload a photo'}
            hint="JPG, PNG or WEBP"
          />
        )}
      </div>
    </div>
  );
}

export default function BasicsStep({ provider, readOnly, onNext, onBack, isFirst }) {
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(basicsSchema),
    defaultValues: {
      fullName: provider.fullName ?? '',
      phone: provider.phone ?? '',
      headline: provider.headline ?? '',
      bio: provider.bio ?? '',
    },
  });

  const { save, saving } = useStepSave({ setError, onNext });

  return (
    <form onSubmit={handleSubmit(save)} noValidate>
      <PhotoPicker provider={provider} readOnly={readOnly} />

      <fieldset disabled={readOnly} className="mt-10 grid gap-5 sm:grid-cols-2">
        <Input label="Full name" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
        <Input
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          prefix="+91"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          className="sm:col-span-2"
          label="Headline"
          placeholder="e.g. Licensed electrician, 8 years in residential wiring"
          hint="One line that sums up what you're great at."
          error={errors.headline?.message}
          {...register('headline')}
        />
        <Textarea
          className="sm:col-span-2"
          label="About you"
          placeholder="Tell customers about your experience, the kind of jobs you love, and what makes you reliable."
          maxLength={1000}
          value={watch('bio')}
          error={errors.bio?.message}
          {...register('bio')}
        />
      </fieldset>

      <StepFooter isFirst={isFirst} onBack={onBack} loading={saving} readOnly={readOnly} onNext={onNext} />
    </form>
  );
}
