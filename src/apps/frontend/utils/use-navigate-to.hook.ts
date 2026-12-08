import { useCallback } from 'react';
import { To, useNavigate } from 'react-router-dom';

import { Logger } from 'frontend/utils/logger';

const useNavigateTo = () => {
  const navigate = useNavigate();

  return useCallback(
    (to: To) => {
      Promise.resolve(navigate(to)).catch((error: unknown) => {
        Logger.error('Navigation failed', { error });
      });
    },
    [navigate],
  );
};

export default useNavigateTo;
