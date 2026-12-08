import React from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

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
import AuthenticationFormLayout from 'frontend/pages/authentication/authentication-form-layout';
import AuthenticationPageLayout from 'frontend/pages/authentication/authentication-page-layout';
import OTPForm from 'frontend/pages/authentication/otp/otp-form';
import { AsyncError } from 'frontend/types';
import useTimer from 'frontend/utils/use-timer.hook';

export const OTPVerificationPage: React.FC = () => {
  const { startTimer, remaininingSecondsStr, isResendEnabled } = useTimer({
    delayInMilliseconds: constant.SEND_OTP_DELAY_IN_MS,
  });

  const navigate = useNavigate();

  const onVerifyOTPSuccess = () => {
    void navigate(routes.DASHBOARD);
  };

  const onResendOTPSuccess = () => {
    startTimer();
    toast.success(
      'OTP has been successfully re-sent. Please check your messages.',
    );
  };

  const onError = (error: AsyncError) => {
    toast.error(error.message);
  };

  const handleBackButtonClick = () => {
    void navigate(routes.LOGIN);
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
          <Heading level={1}>Verify Your Account</Heading>
          <OTPForm
            isResendEnabled={isResendEnabled}
            onError={onError}
            onResendOTPSuccess={onResendOTPSuccess}
            onVerifyOTPSuccess={onVerifyOTPSuccess}
            timerRemainingSeconds={remaininingSecondsStr}
          />
        </Stack>
      </AuthenticationFormLayout>
    </AuthenticationPageLayout>
  );
};

export default OTPVerificationPage;
