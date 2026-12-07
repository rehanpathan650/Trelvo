import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, apiError, mockAuth } from './utils';

let auth;
vi.mock('../context/AuthContext', () => ({
  useAuth: () => auth,
  homeFor: (u) => (u?.role === 'admin' ? '/admin' : '/app'),
}));
vi.mock('../context/ThemeContext', () => ({ useTheme: () => ({ theme: 'light', toggle: () => {} }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const post = vi.fn();
vi.mock('../lib/api', async (orig) => ({ ...(await orig()), api: { post: (...a) => post(...a) } }));

const { default: Login } = await import('../pages/auth/Login');
const { default: Register } = await import('../pages/auth/Register');
const { default: ForgotPassword } = await import('../pages/auth/ForgotPassword');
const { ContactForm } = await import('../pages/marketing/Contact');

beforeEach(() => {
  auth = mockAuth();
  post.mockReset();
});

describe('Login', () => {
  it('validates before calling the API', async () => {
    renderWithProviders(<Login />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('shows the server error message', async () => {
    auth.login.mockRejectedValue(apiError(401, { message: 'Email or password is incorrect' }));
    renderWithProviders(<Login />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    await userEvent.type(screen.getByLabelText('Password'), 'whatever-123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
  });

  it('asks for a code when two-step verification is on', async () => {
    auth.login.mockResolvedValue({ challenge: 'abc.def.ghi' });
    auth.loginTwoFactor.mockResolvedValue({ name: 'Admin User', role: 'admin' });
    renderWithProviders(<Login />);
    await userEvent.type(screen.getByLabelText('Email'), 'admin@trelvo.local');
    await userEvent.type(screen.getByLabelText('Password'), 'admin-pass-123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    const code = await screen.findByLabelText('Authentication code');
    await userEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }));
    expect(await screen.findByText('Enter the 6-digit code')).toBeInTheDocument();

    await userEvent.type(code, '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }));
    expect(auth.loginTwoFactor).toHaveBeenCalledWith('abc.def.ghi', '123456');
  });
});

describe('Register', () => {
  it('enforces the password policy and the terms checkbox', async () => {
    renderWithProviders(<Register />);
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short1');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Use at least 10 characters')).toBeInTheDocument();
    expect(screen.getByText('Please accept the terms to continue')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('maps server field errors onto the form', async () => {
    auth.register.mockRejectedValue(
      apiError(400, {
        message: 'Invalid',
        details: [{ field: 'email', message: 'An account with this email already exists' }],
      }),
    );
    renderWithProviders(<Register />);
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-pass-1');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('An account with this email already exists')).toBeInTheDocument();
    expect(auth.register).toHaveBeenCalledWith({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'long-enough-pass-1',
    });
  });
});

describe('Forgot password', () => {
  it('shows the same confirmation regardless of the account', async () => {
    post.mockResolvedValue({ data: { success: true } });
    renderWithProviders(<ForgotPassword />);
    await userEvent.type(screen.getByLabelText('Email'), 'nobody@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText('Check your email')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'nobody@example.com' });
  });
});

describe('Contact form', () => {
  it('requires a real message and submits with an empty honeypot', async () => {
    post.mockResolvedValue({ data: { success: true } });
    const onSent = vi.fn();
    renderWithProviders(<ContactForm onSent={onSent} />);
    await userEvent.type(screen.getByLabelText(/Your name/), 'Ravi');
    await userEvent.type(screen.getByLabelText(/^Email/), 'ravi@example.com');
    await userEvent.type(screen.getByLabelText(/Message/), 'Too short');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText(/Tell us a little more/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/Message/), ' but now it is long enough to send.');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    await vi.waitFor(() => expect(onSent).toHaveBeenCalled());
    expect(post.mock.calls[0][1]).toMatchObject({ name: 'Ravi', website: '' });
  });
});
