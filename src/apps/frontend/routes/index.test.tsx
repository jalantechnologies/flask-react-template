import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountProvider, AuthProvider } from 'frontend/contexts';
import { AppRoutes } from 'frontend/routes';

const { get, post } = vi.hoisted(() => {
  window.Config = { authenticationMechanism: 'EMAIL' };

  return { get: vi.fn(), post: vi.fn() };
});

vi.mock('axios', () => ({
  default: { create: () => ({ get, post }) },
}));

beforeEach(() => {
  localStorage.setItem(
    'access-token',
    JSON.stringify({
      account_id: 'acc-1',
      token: 'jwt-123',
      expires_at: '2999-01-01T00:00:00Z',
    }),
  );
  window.history.pushState({}, '', '/');
  get.mockResolvedValue({
    data: {
      id: 'acc-1',
      first_name: 'Ada',
      last_name: 'Lovelace',
      username: 'ada@example.com',
    },
  });
});

describe('app routes', () => {
  it('shows the login form after the user logs out', async () => {
    render(
      <AuthProvider>
        <AccountProvider>
          <AppRoutes />
        </AccountProvider>
      </AuthProvider>,
    );

    fireEvent.click(
      await screen.findByRole('button', { name: 'Open user menu' }),
    );
    fireEvent.click(screen.getByTestId('signOut'));

    expect(
      await screen.findByRole('heading', { name: 'Log In' }),
    ).toBeInTheDocument();
    expect(document.location.pathname).toBe('/login');
  });
});
