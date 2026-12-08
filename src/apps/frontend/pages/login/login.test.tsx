import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from 'frontend/contexts';
import { Login } from 'frontend/pages/login';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('axios', () => ({
  default: { create: () => ({ post }) },
}));

const ACCESS_TOKEN_RESPONSE = {
  data: {
    account_id: 'acc-1',
    token: 'jwt-123',
    expires_at: '2999-01-01T00:00:00Z',
  },
};

const LocationProbe: React.FC = () => {
  const { pathname } = useLocation();

  return <span data-testid="pathname">{pathname}</span>;
};

beforeEach(() => {
  post.mockReset();
});

describe('Login', () => {
  it('takes the user to the dashboard after logging in', async () => {
    post.mockResolvedValue(ACCESS_TOKEN_RESPONSE);
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <LocationProbe />
          <Login />
        </MemoryRouter>
      </AuthProvider>,
    );

    await user.type(screen.getByTestId('username'), 'ada@example.com');
    await user.type(screen.getByTestId('password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log In' }));

    await waitFor(() =>
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/),
    );
    expect(post).toHaveBeenCalledWith('/access-tokens', {
      username: 'ada@example.com',
      password: 'password123',
    });
  });
});
