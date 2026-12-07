import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { errorMessage, fieldErrors } from '../../lib/api';
import { Input, PasswordInput, Checkbox } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import AuthLayout from './AuthLayout';
import PasswordMeter from './PasswordMeter';
import { registerSchema } from './schemas';

export default function Register() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema), defaultValues: { terms: false } });

  const onSubmit = async ({ terms: _terms, ...values }) => {
    setError('');
    try {
      const user = await signUp(values);
      toast.success(`Account created. We sent a confirmation link to ${user.email}.`);
      navigate('/app', { replace: true });
    } catch (err) {
      const fields = fieldErrors(err);
      Object.entries(fields).forEach(([k, message]) => setFieldError(k, { message }));
      if (!Object.keys(fields).length) setError(errorMessage(err));
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free to join. Takes about ten minutes start to finish."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="link">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && (
          <p role="alert" className="rounded-lg border border-bad/25 bg-bad/10 px-3.5 py-3 text-sm text-bad">
            {error}
          </p>
        )}
        <Input label="Full name" autoComplete="name" autoFocus {...register('name')} error={errors.name?.message} />
        <Input label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
        <div>
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            hint={
              !errors.password && !watch('password') ? 'At least 10 characters, with a letter and a number.' : undefined
            }
            {...register('password')}
            error={errors.password?.message}
          />
          <PasswordMeter value={watch('password')} />
        </div>
        <Checkbox
          {...register('terms')}
          error={errors.terms?.message}
          label={
            <>
              I agree to the{' '}
              <Link to="/terms" className="link" target="_blank">
                terms
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="link" target="_blank">
                privacy policy
              </Link>
            </>
          }
        />
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
