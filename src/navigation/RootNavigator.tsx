import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import ProfileSetupScreen from '@screens/auth/ProfileSetupScreen';
import CustomSplashScreen from '@screens/CustomSplashScreen';
import LanguageScreen from '@screens/LanguageScreen';
import authService from '@services/auth.service';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@services/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [languageSelected, setLanguageSelected] = useState(false);

  useEffect(() => {
    let unsubscribeProfile: any;

    // Check saved language
    const checkLanguage = async () => {
      try {
        const savedLang = await AsyncStorage.getItem('userLanguage');
        if (savedLang) {
          setLanguageSelected(true);
        }
      } catch (e) {
        console.error("Failed to fetch language", e);
      }
    };
    checkLanguage();

    const unsubscribeAuth = authService.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Listen to user document changes to track profile completion
        unsubscribeProfile = onSnapshot(doc(db, 'users', currentUser.uid), (docSnap) => {
          if (docSnap.exists()) {
            setProfileCompleted(docSnap.data().profileCompleted || false);
          }
          setLoading(false);
        });
      } else {
        setProfileCompleted(false);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  // Show the custom splash screen while waiting for the 2 second animation OR while Firebase loads
  if (showSplash || loading) {
    return (
      <CustomSplashScreen 
        onFinish={() => {
          // If firebase auth has already resolved, we can hide the splash
          // But we also rely on the 2s animation to finish.
          setShowSplash(false);
        }} 
      />
    );
  }

  // Standard Navigation Flow
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!languageSelected ? (
          <Stack.Screen name="Language">
            {(props) => <LanguageScreen {...props} onSelect={() => setLanguageSelected(true)} />}
          </Stack.Screen>
        ) : !user ? (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : !profileCompleted ? (
          <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        ) : (
          <>
            <Stack.Screen name="MainApp" component={MainNavigator} />
            <Stack.Screen name="Language">
              {(props) => (
                <LanguageScreen 
                  {...props} 
                  onSelect={() => {
                    if (props.navigation.canGoBack()) {
                      props.navigation.goBack();
                    } else {
                      setLanguageSelected(true);
                    }
                  }} 
                />
              )}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
