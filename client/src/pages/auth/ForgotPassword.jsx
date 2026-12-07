import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { Input } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import AuthLayout from './AuthLayout';
import { forgotSchema } from './schemas';

export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async ({ email }) => {
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSentTo(email);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" docTitle="Reset password">
        <div className="flex items-start gap-3 rounded-lg bg-accent-soft p-4">
          <MailCheck className="h-5 w-5 shrink-0 text-accent" aria-hidden />
          <p className="text-sm">
            If <strong>{sentTo}</strong> has a Trelvo account, a reset link is on its way. It works once and expires in
            30 minutes.
          </p>
        </div>
        <Button to="/login" variant="secondary" className="mt-6 w-full">
          Back to sign in
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email you signed up with and we will send you a link."
      footer={
        <Link to="/login" className="link">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && (
          <p role="alert" className="text-sm text-bad">
            {error}
          </p>
        )}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          {...register('email')}
          error={errors.email?.message}
        />
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  );
}
