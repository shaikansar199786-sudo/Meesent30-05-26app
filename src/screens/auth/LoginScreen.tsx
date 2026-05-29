import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import authService from '@services/auth.service';
import app from '@services/firebase';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

export default function LoginScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const recaptchaVerifier = useRef<any>(null);

  const handleSendOTP = async () => {
    if (phoneNumber.length !== 10) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Phone Number',
        text2: 'Please enter a valid 10-digit phone number',
      });
      return;
    }

    setLoading(true);

    try {
      // ReCAPTCHA is removed, passing null or a mock if needed by the service
      const confirmation = await authService.sendOTP(`+91${phoneNumber}`, null);
      authService.setConfirmationResult(confirmation);
      
      Toast.show({
        type: 'success',
        text1: 'OTP Sent',
        text2: 'Please check your phone for the verification code',
      });

      navigation.navigate('OTP', {
        phoneNumber: `+91${phoneNumber}`,
      });
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to send OTP',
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
          {/* Logo */}
          <View className="items-center mb-12">
            <View className="w-20 h-20 bg-primary rounded-full items-center justify-center mb-4">
              <Text className="text-white text-4xl font-bold">M</Text>
            </View>
            <Text className="text-3xl font-bold text-primary">Messent App</Text>
            <Text className="text-gray-600 mt-2">Local Need & Jobs</Text>
          </View>

          {/* Title */}
          <Text className="text-2xl font-bold text-gray-900 mb-2">
            {t('auth.welcome_back')}
          </Text>
          <Text className="text-gray-600 mb-8">
            {t('auth.enter_mobile')}
          </Text>

          {/* Phone Input */}
          <View className="flex-row mb-6">
            <View className="bg-gray-100 px-4 py-4 rounded-lg mr-2 items-center justify-center">
              <Text className="text-gray-700 font-semibold">+91</Text>
            </View>
            <TextInput
              className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-4 text-base"
              placeholder="9876543210"
              keyboardType="phone-pad"
              maxLength={10}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
          </View>

          {/* Send OTP Button */}
          <TouchableOpacity
            onPress={handleSendOTP}
            disabled={loading || phoneNumber.length !== 10}
            className={`py-4 rounded-lg ${
              phoneNumber.length === 10 && !loading
                ? 'bg-primary'
                : 'bg-gray-300'
            }`}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-semibold text-base">
                {t('auth.send_otp')}
              </Text>
            )}
          </TouchableOpacity>

          {/* Terms */}
          <Text className="text-center text-xs text-gray-500 mt-6">
            {t('auth.terms_prefix')}{' '}
            <Text className="text-primary font-semibold">{t('auth.tos')}</Text>{' '}
            {t('auth.and')}{' '}
            <Text className="text-primary font-semibold">{t('auth.privacy')}</Text>
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
