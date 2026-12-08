import { useFormik } from 'formik';
import { PhoneNumberUtil } from 'google-libphonenumber';
import * as Yup from 'yup';

import constant from 'frontend/constants';
import routes from 'frontend/constants/routes';
import { useAuthContext } from 'frontend/contexts';
import { AsyncError, PhoneNumber } from 'frontend/types';
import useNavigateTo from 'frontend/utils/use-navigate-to.hook';

interface PhoneLoginFormProps {
  onError: (err: AsyncError) => void;
  onSendOTPSuccess: () => void;
}

const usePhoneLoginForm = ({
  onSendOTPSuccess,
  onError,
}: PhoneLoginFormProps) => {
  const { isSendOTPLoading, sendOTPError, sendOTP } = useAuthContext();

  const navigate = useNavigateTo();

  const formik = useFormik({
    initialValues: {
      countryCode: '+1',
      country: 'US',
      phoneNumber: '',
    },

    validationSchema: Yup.object({
      phoneNumber: Yup.string().required(constant.PHONE_VALIDATION_ERROR),
    }),

    onSubmit: async (values) => {
      const parsedPhoneNumber = PhoneNumberUtil.getInstance().parse(
        values.phoneNumber,
        values.country,
      );
      const isValidPhoneNumber =
        PhoneNumberUtil.getInstance().isValidNumber(parsedPhoneNumber);
      const formattedPhoneNumber = parsedPhoneNumber.getNationalNumber();

      if (!isValidPhoneNumber || !formattedPhoneNumber) {
        onError({ message: constant.PHONE_VALIDATION_ERROR } as AsyncError);
        return;
      }

      const encodedCountryCode = encodeURIComponent(values.countryCode);
      const otpPageUrl = `${routes.VERIFY_OTP}?&country_code=${encodedCountryCode}&phone_number=${formattedPhoneNumber}`;

      try {
        await sendOTP(
          new PhoneNumber({
            country_code: values.countryCode,
            phone_number: formattedPhoneNumber.toString(),
          }),
        );
        onSendOTPSuccess();
        navigate(otpPageUrl);
      } catch (err) {
        onError(err as AsyncError);
      }
    },
  });

  return {
    formik,
    isSendOTPLoading,
    sendOTPError,
  };
};

export default usePhoneLoginForm;
