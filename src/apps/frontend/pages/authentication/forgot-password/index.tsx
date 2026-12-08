import React, { useState } from 'react';
import toast from 'react-hot-toast';

import {
  Button,
  Heading,
  Inline,
  Spacing,
  Stack,
  Variant,
} from 'frontend/components';
import constant from 'frontend/constants';
import routes from 'frontend/constants/routes';
import AuthenticationPageLayout from 'frontend/pages/authentication//authentication-page-layout';
import AuthenticationFormLayout from 'frontend/pages/authentication/authentication-form-layout';
import ForgotPasswordForm from 'frontend/pages/authentication/forgot-password/forgot-password-form';
import ForgotPasswordResendEmail from 'frontend/pages/authentication/forgot-password/forgot-password-resend-email';
import { AsyncError } from 'frontend/types';
import useNavigateTo from 'frontend/utils/use-navigate-to.hook';
import useTimer from 'frontend/utils/use-timer.hook';

export const ForgotPassword: React.FC = () => {
  const passwordResendDelayInSeconds = 60_000;

  const navigate = useNavigateTo();

  const [isResendEmailPage, setIsResendEmailPage] = useState(false);
  const [username, setUsername] = useState('');

  const { startTimer, remaininingSecondsStr, isResendEnabled } = useTimer({
    delayInMilliseconds: passwordResendDelayInSeconds,
  });

  const onSendEmailSuccess = (newUsername: string) => {
    startTimer();
    setUsername(newUsername);
    setIsResendEmailPage(true);
  };

  const onResendEmailSuccess = () => {
    startTimer();
    toast.success(constant.PASSWORD_RESET_LINK_RESENT_MESSAGE);
  };

  const onError = (error: AsyncError) => {
    toast.error(error.message);
  };

  const handleBackButtonClick = () => {
    if (isResendEmailPage) {
      setIsResendEmailPage(false);
    } else {
      navigate(routes.LOGIN);
    }
  };

  return (
    <AuthenticationPageLayout>
      <AuthenticationFormLayout>
        <Stack gap={Spacing.Lg}>
          <Inline>
            <Button variant={Variant.Secondary} onClick={handleBackButtonClick}>
              Back
            </Button>
          </Inline>
          <Heading level={1}>Forgot Password?</Heading>
          {isResendEmailPage ? (
            <ForgotPasswordResendEmail
              isResendEnabled={isResendEnabled}
              onSuccess={onResendEmailSuccess}
              onError={onError}
              username={username}
              timerRemainingSeconds={remaininingSecondsStr}
            />
          ) : (
            <ForgotPasswordForm
              onSuccess={onSendEmailSuccess}
              onError={onError}
            />
          )}
        </Stack>
      </AuthenticationFormLayout>
    </AuthenticationPageLayout>
  );
};

export default ForgotPassword;
