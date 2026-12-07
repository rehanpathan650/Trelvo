import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';

export function renderWithProviders(ui, { route = '/' } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  );
}

export const apiError = (status, data) => Object.assign(new Error('Request failed'), { response: { status, data } });

export const mockAuth = (overrides = {}) => ({
  user: null,
  booting: false,
  login: vi.fn(),
  loginTwoFactor: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  reset: vi.fn(),
  ...overrides,
});
