import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import {
  createMemoryRouter,
  RouterProvider,
  useBlocker,
} from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import useNavigateTo from 'frontend/utils/use-navigate-to.hook';

const GoToAbout: React.FC = () => {
  const navigate = useNavigateTo();

  return (
    <button type="button" onClick={() => navigate('/about')}>
      Go
    </button>
  );
};

const FailingBlocker: React.FC<{ error: Error }> = ({ error }) => {
  useBlocker(() => {
    throw error;
  });

  return <GoToAbout />;
};

const visit = (element: React.ReactElement) => {
  const router = createMemoryRouter([
    { path: '/', element },
    { path: '/about', element: <h1>About</h1> },
  ]);
  render(<RouterProvider router={router} />);

  return router;
};

const go = () => userEvent.setup().click(screen.getByRole('button'));

describe('useNavigateTo', () => {
  it('takes the user to the destination', async () => {
    const router = visit(<GoToAbout />);

    await go();

    expect(await screen.findByRole('heading')).toHaveTextContent('About');
    expect(router.state.location.pathname).toBe('/about');
  });

  it('logs a failed navigation and leaves the user in place', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('blocker failed');
    const router = visit(<FailingBlocker error={error} />);

    await go();

    await waitFor(() =>
      expect(log).toHaveBeenCalledWith('Navigation failed', { error }),
    );
    expect(router.state.location.pathname).toBe('/');
  });
});
