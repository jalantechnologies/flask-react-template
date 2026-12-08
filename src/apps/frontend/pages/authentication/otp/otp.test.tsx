import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from 'frontend/contexts';
import { OTPVerificationPage } from 'frontend/pages/authentication/otp';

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

const PHONE_QUERY = '?country_code=%2B1&phone_number=2015550123';

const visit = (query: string) => {
  window.location.search = query;

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/otp/verify']}>
        <LocationProbe />
        <OTPVerificationPage />
      </MemoryRouter>
    </AuthProvider>,
  );
};

beforeEach(() => {
  post.mockReset();
});

describe('OTPVerificationPage', () => {
  it('takes the user to the dashboard after verifying the code', async () => {
    post.mockResolvedValue(ACCESS_TOKEN_RESPONSE);
    const user = userEvent.setup();
    visit(PHONE_QUERY);

    await user.type(screen.getByLabelText('Digit 1'), '1');
    await user.type(screen.getByLabelText('Digit 2'), '2');
    await user.type(screen.getByLabelText('Digit 3'), '3');
    await user.type(screen.getByLabelText('Digit 4'), '4');
    await user.click(screen.getByRole('button', { name: 'Verify' }));

    await waitFor(() =>
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/),
    );
    expect(post).toHaveBeenCalledWith('/access-tokens', {
      phone_number: { country_code: '+1', phone_number: '2015550123' },
      otp_code: '1234',
    });
  });

  it('takes the user to the login page from the back button', async () => {
    const user = userEvent.setup();
    visit(PHONE_QUERY);
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/otp\/verify$/);

    await user.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/login$/);
  });

  it('sends a user without a phone number to the login page', async () => {
    visit('');

    await waitFor(() =>
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/login$/),
    );
  });
});
