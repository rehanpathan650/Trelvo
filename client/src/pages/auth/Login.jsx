import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, homeFor } from '../../context/AuthContext';
import { errorMessage, fieldErrors } from '../../lib/api';
import { Input, PasswordInput } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import AuthLayout from './AuthLayout';
import { loginSchema, codeSchema } from './schemas';

function FormError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-bad/25 bg-bad/10 px-3.5 py-3 text-sm text-bad">
      {children}
    </p>
  );
}

function TwoFactorStep({ challenge, onDone, onCancel }) {
  const { loginTwoFactor } = useAuth();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(codeSchema) });

  const onSubmit = async ({ code }) => {
    setError('');
    try {
      onDone(await loginTwoFactor(challenge, code));
    } catch (err) {
      if (err?.response?.data?.code === 'mfa_expired')
        onCancel('That sign-in attempt expired. Enter your password again.');
      else setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="flex items-start gap-3 rounded-lg bg-accent-soft p-4 text-sm">
        <ShieldCheck className="h-5 w-5 shrink-0 text-accent" aria-hidden />
        <p>Open your authenticator app and enter the 6-digit code for Trelvo.</p>
      </div>
      <FormError>{error}</FormError>
      <Input
        label="Authentication code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        inputClassName="text-center font-mono text-xl tracking-[0.4em]"
        data-autofocus
        autoFocus
        {...register('code')}
        error={errors.code?.message}
      />
      <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
        Verify and sign in
      </Button>
      <button type="button" onClick={() => onCancel()} className="w-full text-center text-sm text-muted hover:text-ink">
        Use a different account
      </button>
    </form>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState(null);

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const finish = (user) => {
    toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
    const from = location.state?.from;
    const home = homeFor(user);
    navigate(from && from.startsWith(home) ? from : home, { replace: true });
  };

  const onSubmit = async (values) => {
    setError('');
    try {
      const result = await login(values);
      if (result.challenge) setChallenge(result.challenge);
      else finish(result.user);
    } catch (err) {
      const fields = fieldErrors(err);
      Object.entries(fields).forEach(([k, message]) => setFieldError(k, { message }));
      if (!Object.keys(fields).length) setError(errorMessage(err));
    }
  };

  if (challenge) {
    return (
      <AuthLayout title="Two-step verification" subtitle="One more step to keep the admin console safe.">
        <TwoFactorStep
          challenge={challenge}
          onDone={finish}
          onCancel={(msg) => {
            setChallenge(null);
            setError(msg || '');
          }}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Pick up where you left off."
      footer={
        <>
          New to Trelvo?{' '}
          <Link to="/register" className="link">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormError>{error}</FormError>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          {...register('email')}
          error={errors.email?.message}
        />
        <div>
          <PasswordInput label="Password" autoComplete="current-password" {...register('password')} error={errors.password?.message} />
          {/* After the field, so Tab goes email -> password -> sign in. */}
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-medium text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
