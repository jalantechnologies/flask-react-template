import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import routes from 'frontend/constants/routes';
import { ResetPasswordProvider } from 'frontend/contexts/reset-password.provider';
import { ResetPassword } from 'frontend/pages/authentication/reset-password';

const { patch } = vi.hoisted(() => ({ patch: vi.fn() }));

vi.mock('axios', () => ({
  default: { create: () => ({ patch }) },
}));

const LocationProbe: React.FC = () => {
  const { pathname } = useLocation();

  return <span data-testid="pathname">{pathname}</span>;
};

beforeEach(() => {
  patch.mockReset();
});

describe('ResetPassword', () => {
  it('takes the user to the login page after resetting the password', async () => {
    patch.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(
      <ResetPasswordProvider>
        <MemoryRouter
          initialEntries={['/accounts/acc-1/reset_password?token=reset-123']}
        >
          <LocationProbe />
          <Routes>
            <Route path={routes.RESET_PASSWORD} element={<ResetPassword />} />
          </Routes>
        </MemoryRouter>
      </ResetPasswordProvider>,
    );

    await user.type(screen.getByTestId('password'), 'password123');
    await user.type(screen.getByTestId('confirmPassword'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Reset Password' }));

    await waitFor(() =>
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/login$/),
    );
    expect(patch).toHaveBeenCalledWith('/accounts/acc-1', {
      new_password: 'password123',
      token: 'reset-123',
    });
  });
});
