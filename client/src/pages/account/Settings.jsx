import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Laptop, LogOut, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  useSessions,
  useRevokeSession,
  useChangePassword,
  useDeleteAccount,
  useTwoFactorSetup,
  useTwoFactorEnable,
  useTwoFactorDisable,
  useResendVerification,
} from '../../hooks/queries';
import { errorMessage, fieldErrors } from '../../lib/api';
import { timeAgo } from '../../lib/utils';
import PageHeader from '../../components/layout/PageHeader';
import Tabs from '../../components/ui/Tabs';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Badge, Card, CardHeader } from '../../components/ui/misc';
import PasswordMeter from '../auth/PasswordMeter';
import { newPassword } from '../auth/schemas';

function applyServerErrors(err, setError) {
  const fields = fieldErrors(err);
  Object.entries(fields).forEach(([k, message]) => setError(k, { message }));
  if (!Object.keys(fields).length) toast.error(errorMessage(err));
}

/* --------------------------------- account -------------------------------- */

function AccountTab() {
  const { user } = useAuth();
  const resend = useResendVerification();
  return (
    <Card>
      <CardHeader title="Account" description="Your sign-in details." />
      <dl className="divide-y divide-line">
        <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-3 sm:px-6">
          <dt className="text-sm text-muted">Name</dt>
          <dd className="sm:col-span-2">{user.name}</dd>
        </div>
        <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-3 sm:px-6">
          <dt className="text-sm text-muted">Email</dt>
          <dd className="flex flex-wrap items-center gap-3 sm:col-span-2">
            {user.email}
            {user.emailVerified ? (
              <Badge tone="ok">Verified</Badge>
            ) : (
              <>
                <Badge tone="warn">Not verified</Badge>
                <button
                  type="button"
                  className="text-sm font-medium text-accent hover:underline disabled:opacity-50"
                  disabled={resend.isPending || resend.isSuccess}
                  onClick={() =>
                    resend.mutate(undefined, {
                      onSuccess: () => toast.success('Confirmation email sent'),
                      onError: (e) => toast.error(errorMessage(e)),
                    })
                  }
                >
                  {resend.isSuccess ? 'Sent' : 'Resend link'}
                </button>
              </>
            )}
          </dd>
        </div>
        <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-3 sm:px-6">
          <dt className="text-sm text-muted">Role</dt>
          <dd className="capitalize sm:col-span-2">{user.role}</dd>
        </div>
      </dl>
    </Card>
  );
}

/* -------------------------------- security -------------------------------- */

const passwordSchema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

function PasswordCard() {
  const change = useChangePassword();
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(passwordSchema) });

  const onSubmit = ({ confirm: _c, ...body }) =>
    change.mutateAsync(body).then(
      (res) => {
        reset();
        toast.success(
          res.revoked ? `Password changed. ${res.revoked} other device(s) signed out.` : 'Password changed',
        );
      },
      (err) => applyServerErrors(err, setError),
    );

  return (
    <Card>
      <CardHeader title="Password" description="Changing it signs out every other device." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-5 p-5 sm:p-6 md:max-w-md">
        <PasswordInput
          label="Current password"
          autoComplete="current-password"
          {...register('currentPassword')}
          error={errors.currentPassword?.message}
        />
        <div>
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            {...register('newPassword')}
            error={errors.newPassword?.message}
          />
          <PasswordMeter value={watch('newPassword')} />
        </div>
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          {...register('confirm')}
          error={errors.confirm?.message}
        />
        <div>
          <Button type="submit" loading={change.isPending}>
            Update password
          </Button>
        </div>
      </form>
    </Card>
  );
}

const describeAgent = (ua = '') => {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Mac OS/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Unknown OS';
  return { label: `${browser} on ${os}`, mobile: /Android|iPhone|iPad|Mobile/.test(ua) };
};

function SessionsCard() {
  const { data, isLoading } = useSessions();
  const revoke = useRevokeSession();
  const { logoutEverywhere } = useAuth();
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader
        title="Signed-in devices"
        description="Sign out anything you don't recognise."
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await logoutEverywhere();
              toast.success('Signed out on every device');
              navigate('/login', { replace: true });
            }}
          >
            <LogOut className="h-4 w-4" /> Sign out everywhere
          </Button>
        }
      />
      {isLoading ? (
        <div className="space-y-3 p-6">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {data?.map((s) => {
            const agent = describeAgent(s.userAgent);
            const Icon = agent.mobile ? Smartphone : Laptop;
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sunken text-muted">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {agent.label} {s.current && <Badge tone="accent">This device</Badge>}
                  </p>
                  <p className="text-sm text-muted">
                    {s.ip} · active {timeAgo(s.lastUsedAt)}
                  </p>
                </div>
                {!s.current && (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={revoke.isPending && revoke.variables === s.id}
                    onClick={() =>
                      revoke.mutate(s.id, {
                        onSuccess: () => toast.success('Device signed out'),
                        onError: (e) => toast.error(errorMessage(e)),
                      })
                    }
                  >
                    Sign out
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function TwoFactorCard() {
  const { user, setUser } = useAuth();
  const setup = useTwoFactorSetup();
  const enable = useTwoFactorEnable();
  const disable = useTwoFactorDisable();
  const [disabling, setDisabling] = useState(false);
  const enableForm = useForm({
    resolver: zodResolver(z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') })),
  });
  const disableForm = useForm({
    resolver: zodResolver(
      z.object({
        password: z.string().min(1, 'Enter your password'),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
      }),
    ),
  });

  const onEnable = (body) =>
    enable.mutateAsync(body).then(
      (res) => {
        setUser(res.user);
        setup.reset();
        toast.success('Two-step verification is on');
      },
      (err) => applyServerErrors(err, enableForm.setError),
    );

  const onDisable = (body) =>
    disable.mutateAsync(body).then(
      (res) => {
        setUser(res.user);
        setDisabling(false);
        disableForm.reset();
        toast.success('Two-step verification is off');
      },
      (err) => applyServerErrors(err, disableForm.setError),
    );

  return (
    <Card>
      <CardHeader
        title="Two-step verification"
        description="Require a code from an authenticator app when signing in."
        action={user.twoFactorEnabled ? <Badge tone="ok">On</Badge> : <Badge>Off</Badge>}
      />
      <div className="p-5 sm:p-6">
        {user.twoFactorEnabled ? (
          <Button variant="secondary" onClick={() => setDisabling(true)}>
            Turn off
          </Button>
        ) : setup.data ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[auto_1fr]">
            <img
              src={setup.data.qr}
              alt="QR code for your authenticator app"
              className="h-48 w-48 rounded-lg border border-line bg-white p-2"
            />
            <form onSubmit={enableForm.handleSubmit(onEnable)} noValidate className="space-y-4">
              <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
                <li>Scan the QR code with Google Authenticator, 1Password, Authy or similar.</li>
                <li>Enter the 6-digit code it shows.</li>
              </ol>
              <p className="text-sm text-muted">
                Can't scan? Enter this key:{' '}
                <code className="break-all rounded bg-sunken px-1.5 py-0.5 font-mono text-xs text-ink">
                  {setup.data.secret}
                </code>
              </p>
              <Input
                label="Code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="max-w-[200px]"
                inputClassName="font-mono tracking-[0.3em]"
                {...enableForm.register('code')}
                error={enableForm.formState.errors.code?.message}
              />
              <Button type="submit" loading={enable.isPending}>
                Turn on
              </Button>
            </form>
          </div>
        ) : (
          <Button
            onClick={() => setup.mutate(undefined, { onError: (e) => toast.error(errorMessage(e)) })}
            loading={setup.isPending}
          >
            <ShieldCheck className="h-4 w-4" /> Set up
          </Button>
        )}
      </div>

      <Modal open={disabling} onClose={() => setDisabling(false)} title="Turn off two-step verification" size="sm">
        <form onSubmit={disableForm.handleSubmit(onDisable)} noValidate className="space-y-4">
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            {...disableForm.register('password')}
            error={disableForm.formState.errors.password?.message}
          />
          <Input
            label="Code from your app"
            inputMode="numeric"
            maxLength={6}
            {...disableForm.register('code')}
            error={disableForm.formState.errors.code?.message}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDisabling(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={disable.isPending}>
              Turn off
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

function DangerCard() {
  const [open, setOpen] = useState(false);
  const remove = useDeleteAccount();
  const { reset: clearAuth } = useAuth();
  const navigate = useNavigate();
  const form = useForm({ resolver: zodResolver(z.object({ password: z.string().min(1, 'Enter your password') })) });

  const onDelete = (body) =>
    remove.mutateAsync(body).then(
      () => {
        clearAuth();
        toast.success('Your account and documents were deleted');
        navigate('/', { replace: true });
      },
      (err) => applyServerErrors(err, form.setError),
    );

  return (
    <Card className="border-bad/30">
      <CardHeader
        title="Delete account"
        description="Removes your profile, every uploaded document and all sessions. This can't be undone."
      />
      <div className="p-5 sm:p-6">
        <Button variant="danger" onClick={() => setOpen(true)}>
          <Trash2 className="h-4 w-4" /> Delete my account
        </Button>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Delete your account?"
        description="Enter your password to confirm. Everything is removed straight away."
        size="sm"
      >
        <form onSubmit={form.handleSubmit(onDelete)} noValidate className="space-y-4">
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            {...form.register('password')}
            error={form.formState.errors.password?.message}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button type="submit" variant="danger" loading={remove.isPending}>
              Delete permanently
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const [tab, setTab] = useState('account');
  const isAdmin = user.role === 'admin';
  const home = isAdmin ? { label: 'Dashboard', to: '/admin' } : { label: 'Overview', to: '/app' };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your account and how you sign in."
        breadcrumbs={[home, { label: 'Settings' }]}
      />
      <Tabs
        label="Settings sections"
        value={tab}
        onChange={setTab}
        className="mb-6"
        tabs={[
          { value: 'account', label: 'Account' },
          { value: 'security', label: 'Security' },
          { value: 'sessions', label: 'Devices' },
        ]}
      />
      <div className="space-y-6" role="tabpanel">
        {tab === 'account' && (
          <>
            <AccountTab />
            {!isAdmin && <DangerCard />}
          </>
        )}
        {tab === 'security' && (
          <>
            <PasswordCard />
            {isAdmin && <TwoFactorCard />}
          </>
        )}
        {tab === 'sessions' && <SessionsCard />}
      </div>
    </>
  );
}
