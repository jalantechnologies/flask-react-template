import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from 'frontend/contexts';
import { PhoneLogin } from 'frontend/pages/authentication/phone-login';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('axios', () => ({
  default: { create: () => ({ post }) },
}));

const LocationProbe: React.FC = () => {
  const { pathname, search } = useLocation();

  return <span data-testid="location">{`${pathname}${search}`}</span>;
};

beforeEach(() => {
  post.mockReset();
});

describe('PhoneLogin', () => {
  it('takes the user to code verification after sending the code', async () => {
    post.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <LocationProbe />
          <PhoneLogin />
        </MemoryRouter>
      </AuthProvider>,
    );

    await user.type(screen.getByTestId('phoneNumber'), '2015550123');
    await user.click(screen.getByRole('button', { name: 'Get OTP' }));

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        /^\/otp\/verify\?&country_code=%2B1&phone_number=2015550123$/,
      ),
    );
    expect(post).toHaveBeenCalledWith('/accounts', {
      phone_number: { country_code: '+1', phone_number: '2015550123' },
    });
  });
});
