import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { api, errorMessage, fieldErrors } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { PasswordInput } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import AuthLayout from './AuthLayout';
import PasswordMeter from './PasswordMeter';
import { resetSchema } from './schemas';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { reset: clearAuth } = useAuth();
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(resetSchema) });

  const onSubmit = async ({ password }) => {
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password });
      clearAuth();
      setDone(true);
    } catch (err) {
      const fields = fieldErrors(err);
      if (fields.password) setFieldError('password', { message: fields.password });
      else setError(errorMessage(err));
    }
  };

  if (!token) {
    return (
      <AuthLayout title="Link missing" subtitle="This page needs the link from your reset email.">
        <Button to="/forgot-password" className="w-full">
          Request a new link
        </Button>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password updated" docTitle="Reset password">
        <div className="flex items-start gap-3 rounded-lg bg-ok/10 p-4 text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden />
          <p>Your password has changed and every device was signed out. Sign in with your new password.</p>
        </div>
        <Button to="/login" className="mt-6 w-full" size="lg">
          Sign in
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="You will be signed out everywhere once it is saved.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && (
          <p role="alert" className="rounded-lg border border-bad/25 bg-bad/10 px-3.5 py-3 text-sm text-bad">
            {error}{' '}
            <Link to="/forgot-password" className="link">
              Request a new link
            </Link>
          </p>
        )}
        <div>
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            autoFocus
            {...register('password')}
            error={errors.password?.message}
          />
          <PasswordMeter value={watch('password')} />
        </div>
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          {...register('confirm')}
          error={errors.confirm?.message}
        />
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Save password
        </Button>
      </form>
    </AuthLayout>
  );
}
