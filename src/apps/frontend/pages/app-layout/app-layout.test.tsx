import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AccountProvider, AuthProvider } from 'frontend/contexts';
import { AppLayout } from 'frontend/pages/app-layout/app-layout';

const LocationProbe: React.FC = () => {
  const { pathname } = useLocation();

  return <span data-testid="pathname">{pathname}</span>;
};

describe('AppLayout', () => {
  it('signs the user out and takes them to the login page', async () => {
    localStorage.setItem(
      'access-token',
      JSON.stringify({ account_id: 'acc-1', token: 'jwt-123' }),
    );
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AccountProvider>
          <MemoryRouter>
            <LocationProbe />
            <AppLayout />
          </MemoryRouter>
        </AccountProvider>
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Open user menu' }));
    await user.click(screen.getByTestId('signOut'));

    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/login$/);
    expect(localStorage.getItem('access-token')).toBeNull();
  });
});
