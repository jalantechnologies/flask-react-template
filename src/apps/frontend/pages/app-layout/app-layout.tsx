import React, { PropsWithChildren } from 'react';

import { AppShell, NavItemSpec } from 'frontend/components';
import DashboardIcon from 'frontend/components/icons/dashboard-icon';
import routes from 'frontend/constants/routes';
import { useAccountContext, useAuthContext } from 'frontend/contexts';
import useNavigateTo from 'frontend/utils/use-navigate-to.hook';

const NAV_ITEMS: NavItemSpec[] = [
  {
    icon: <DashboardIcon />,
    label: 'Dashboard',
    path: routes.DASHBOARD,
  },
];

export const AppLayout: React.FC<PropsWithChildren> = ({ children }) => {
  const navigate = useNavigateTo();
  const { logout } = useAuthContext();
  const { accountDetails } = useAccountContext();

  const handleSignOut = () => {
    logout();
    navigate(routes.LOGIN);
  };

  return (
    <AppShell
      brand="Better"
      logoSrc="/assets/img/better-logo.png"
      navItems={NAV_ITEMS}
      userName={accountDetails.displayName()}
      userEmail={accountDetails.username}
      onSignOut={handleSignOut}
    >
      {children}
    </AppShell>
  );
};

export default AppLayout;
