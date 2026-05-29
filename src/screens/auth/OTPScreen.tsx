import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import authService from '@services/auth.service';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

export default function OTPScreen({ route, navigation }: any) {
  const { t } = useTranslation();
  const { phoneNumber } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<TextInput[]>([]);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const code = otp.join('');

    if (code.length !== 6) {
      Toast.show({
        type: 'error',
        text1: t('auth.invalid_otp_title'),
        text2: t('auth.enter_6_digits'),
      });
      return;
    }

    setLoading(true);

    try {
      const confirmation = authService.getConfirmationResult();
      if (!confirmation) {
        throw new Error(t('auth.session_expired'));
      }
      const { isNewUser } = await authService.verifyOTP(confirmation, code);
      
      Toast.show({
        type: 'success',
        text1: t('auth.verification_success'),
        text2: t('auth.welcome_msg'),
      });

      if (isNewUser) {
        navigation.navigate('ProfileSetup');
      } else {
        // Navigate to home/main app (handled by RootNavigator)
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('auth.verification_failed'),
        text2: error.message || t('auth.invalid_otp_retry'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="flex-1 justify-center px-6">
          <Text className="text-3xl font-bold text-gray-900 mb-2">
            {t('auth.verify_otp_title')}
          </Text>
          <Text className="text-gray-600 mb-8">
            {t('auth.sent_to')} <Text className="font-bold">{phoneNumber}</Text>
          </Text>

          {/* OTP Inputs */}
          <View className="flex-row justify-between mb-8">
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref: any) => (inputRefs.current[index] = ref)}
                className="w-12 h-14 bg-gray-50 border border-gray-200 rounded-lg text-center text-xl font-bold text-primary"
                keyboardType="number-pad"
                maxLength={1}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
              />
            ))}
          </View>

          {/* Verify Button */}
          <TouchableOpacity
            onPress={handleVerifyOTP}
            disabled={loading || otp.join('').length !== 6}
            className={`py-4 rounded-lg ${
              otp.join('').length === 6 && !loading
                ? 'bg-primary'
                : 'bg-gray-300'
            }`}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-semibold text-base">
                {t('auth.verify_continue')}
              </Text>
            )}
          </TouchableOpacity>

          {/* Resend Timer */}
          <View className="flex-row justify-center mt-6">
            {canResend ? (
              <TouchableOpacity onPress={() => {/* Handle resend */}}>
                <Text className="text-primary font-semibold">{t('auth.resend_otp')}</Text>
              </TouchableOpacity>
            ) : (
              <Text className="text-gray-500">
                {t('auth.resend_in')} <Text className="text-primary font-bold">{timer}s</Text>
              </Text>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
