import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { useAuth, homeFor } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import AuthLayout from './AuthLayout';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { user, refreshUser } = useAuth();
  const [state, setState] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token ? '' : 'This page needs the link from your confirmation email.');
  const ran = useRef(false);

  useEffect(() => {
    // Tokens are single-use, so make sure StrictMode's double effect can't burn it.
    if (!token || ran.current) return;
    ran.current = true;
    api
      .post('/auth/verify-email', { token })
      .then(async () => {
        setState('ok');
        if (user) await refreshUser().catch(() => {});
      })
      .catch((err) => {
        setState('error');
        setMessage(errorMessage(err));
      });
  }, [token, user, refreshUser]);

  return (
    <AuthLayout title="Confirm your email" docTitle="Verify email">
      {state === 'loading' && (
        <p className="flex items-center gap-3 text-muted" role="status">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Confirming…
        </p>
      )}
      {state === 'ok' && (
        <>
          <div className="flex items-start gap-3 rounded-lg bg-ok/10 p-4 text-sm" role="status">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden />
            <p>Your email is confirmed. You can now submit your application.</p>
          </div>
          <Button to={user ? homeFor(user) : '/login'} className="mt-6 w-full" size="lg">
            {user ? 'Go to dashboard' : 'Sign in'}
          </Button>
        </>
      )}
      {state === 'error' && (
        <>
          <div className="flex items-start gap-3 rounded-lg bg-bad/10 p-4 text-sm" role="alert">
            <XCircle className="h-5 w-5 shrink-0 text-bad" aria-hidden />
            <p>{message}</p>
          </div>
          <Button to={user ? '/app' : '/login'} variant="secondary" className="mt-6 w-full">
            {user ? 'Back to dashboard' : 'Sign in to resend'}
          </Button>
        </>
      )}
    </AuthLayout>
  );
}
