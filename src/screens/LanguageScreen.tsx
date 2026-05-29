import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

const LANGUAGES = [
  { id: 'en', name: 'English', nativeName: 'English' },
  { id: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { id: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { id: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

export default function LanguageScreen({ onSelect }: { onSelect: () => void }) {
  const { t, i18n } = useTranslation();
  const [selectedLanguage, setSelectedLanguage] = useState(i18n.language || 'en');

  const handleContinue = async () => {
    try {
      await i18n.changeLanguage(selectedLanguage);
      onSelect(); // Tell RootNavigator we are done
    } catch (e) {
      console.error("Failed to save language", e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="language" size={32} color="#bc36ad" />
        </View>
        <Text style={styles.title}>{t('language_screen.title')}</Text>
        <Text style={styles.subtitle}>{t('language_screen.subtitle')}</Text>
      </View>

      <View style={styles.listContainer}>
        {LANGUAGES.map((lang) => {
          const isSelected = selectedLanguage === lang.id;
          return (
            <TouchableOpacity
              key={lang.id}
              activeOpacity={0.7}
              style={[
                styles.languageCard,
                isSelected && styles.languageCardActive
              ]}
              onPress={() => setSelectedLanguage(lang.id)}
            >
              <View style={styles.cardLeft}>
                <Text style={[styles.nativeName, isSelected && styles.textActive]}>
                  {lang.nativeName}
                </Text>
                <Text style={[styles.englishName, isSelected && styles.textActive]}>
                  {lang.name}
                </Text>
              </View>
              <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue}>
          <Text style={styles.continueBtnText}>{t('language_screen.continue')}</Text>
          <Ionicons name="arrow-forward" size={20} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 30,
    marginBottom: 30,
    alignItems: 'center',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#fdf4ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fae8ff',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 6,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    textAlign: 'center',
  },
  listContainer: {
    paddingHorizontal: 24,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  languageCardActive: {
    backgroundColor: '#fdf4ff',
    borderColor: '#bc36ad',
  },
  cardLeft: {
    flex: 1,
  },
  nativeName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 2,
  },
  englishName: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textActive: {
    color: '#bc36ad',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActive: {
    borderColor: '#bc36ad',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#bc36ad',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 30,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  continueBtn: {
    backgroundColor: '#bc36ad',
    flexDirection: 'row',
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  continueBtnText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '800',
    marginRight: 6,
  }
});
