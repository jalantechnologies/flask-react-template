import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from 'frontend/contexts';
import { Signup } from 'frontend/pages/authentication/signup';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('axios', () => ({
  default: { create: () => ({ post }) },
}));

const LocationProbe: React.FC = () => {
  const { pathname } = useLocation();

  return <span data-testid="pathname">{pathname}</span>;
};

beforeEach(() => {
  post.mockReset();
});

describe('Signup', () => {
  it('takes the user to the login page after signing up', async () => {
    post.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/signup']}>
          <LocationProbe />
          <Signup />
        </MemoryRouter>
      </AuthProvider>,
    );

    await user.type(screen.getByTestId('firstName'), 'Ada');
    await user.type(screen.getByTestId('lastName'), 'Lovelace');
    await user.type(screen.getByTestId('username'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.type(screen.getByLabelText('Re-type Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() =>
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/login$/),
    );
    expect(post).toHaveBeenCalledWith('/accounts', {
      first_name: 'Ada',
      last_name: 'Lovelace',
      username: 'ada@example.com',
      password: 'password123',
    });
  });
});
