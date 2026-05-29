import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '@services/firebase';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

export default function ProfileSetupScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSaveProfile = async () => {
    if (!name || !email) {
      Toast.show({
        type: 'error',
        text1: t('profile_setup.required_fields'),
        text2: t('profile_setup.enter_name_email'),
      });
      return;
    }

    setLoading(true);
    const userId = auth.currentUser?.uid;
    try {
      let profileImageUrl = '';

      if (image && userId) {
        const response = await fetch(image);
        const blob = await response.blob();
        const storageRef = ref(storage, `profiles/${userId}`);
        await uploadBytes(storageRef, blob);
        profileImageUrl = await getDownloadURL(storageRef);
      }

      if (userId) {
        await updateDoc(doc(db, 'users', userId), {
          name,
          email,
          location,
          profileImage: profileImageUrl,
          profileCompleted: true,
          updatedAt: new Date(),
        });

        Toast.show({
          type: 'success',
          text1: t('profile_setup.profile_updated'),
          text2: t('profile_setup.account_ready'),
        });

        // Navigation to main app is handled by RootNavigator observing auth state
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('profile_setup.update_failed'),
        text2: error.message || t('profile_setup.something_wrong'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.title}>{t('profile_setup.complete_profile')}</Text>
          <Text style={styles.subtitle}>{t('profile_setup.tell_us_about_you')}</Text>

          {/* Profile Image Picker */}
          <TouchableOpacity onPress={pickImage} style={styles.imagePickerContainer}>
            <View style={styles.imagePreviewContainer}>
              {image ? (
                <Image source={{ uri: image }} style={styles.imagePreview} />
              ) : (
                <View style={styles.addPhotoContainer}>
                  <Text style={styles.addPhotoText}>{t('profile_setup.add_photo')}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Form Fields */}
          <View style={styles.formContainer}>
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>{t('profile_setup.full_name')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('profile_setup.john_doe')}
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>{t('profile_setup.email_address')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('profile_setup.john_email')}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>{t('profile_setup.location_city')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('profile_setup.mumbai_india')}
                value={location}
                onChangeText={setLocation}
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSaveProfile}
            disabled={loading}
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.submitButtonText}>
                {t('profile_setup.start_exploring')}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 48,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    color: '#6B7280',
    marginBottom: 32,
  },
  imagePickerContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  imagePreviewContainer: {
    width: 128,
    height: 128,
    backgroundColor: '#F3F4F6',
    borderRadius: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#2563EB',
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  addPhotoContainer: {
    alignItems: 'center',
  },
  addPhotoText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: 'bold',
  },
  formContainer: {
    marginBottom: 16,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  label: {
    color: '#374151',
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 8,
    marginTop: 40,
    marginBottom: 40,
    backgroundColor: '#2563EB',
  },
  submitButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  submitButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 16,
  },
});
