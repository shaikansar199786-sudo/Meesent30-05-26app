import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

interface SidebarProps {
  visible: boolean;
  onClose: () => void;
  navigation: any;
}

export default function JobsSidebar({ visible, onClose, navigation }: SidebarProps) {
  const { t } = useTranslation();
  const [jobsExpanded, setJobsExpanded] = useState(false);
  const [profile, setProfile] = useState({ 
    name: 'Guest User', 
    email: 'user@example.com',
    isVerified: true 
  });
  const slideAnim = useRef(new Animated.Value(-width)).current;

  useEffect(() => {
    if (visible) {
      fetchProfile();
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const fetchProfile = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const docSnap = await getDoc(doc(db, 'users', userId));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile({
          name: data.name || 'Store1',
          email: auth.currentUser?.email || 'user@example.com',
          isVerified: data.isVerified !== false // Defaults to true visually for demo if undefined
        });
      }
    } catch (error) {
      console.error("Error fetching sidebar profile:", error);
    }
  };

  const handleLogout = async () => {
    try {
      onClose();
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const MenuItem = ({ icon, label, onPress, hasDropdown = false, expanded = false, isActive = false }: any) => (
    <View>
      <TouchableOpacity 
        onPress={onPress}
        style={[styles.menuItem, isActive && styles.menuItemActive]}
        activeOpacity={0.7}
      >
        <View style={styles.menuItemLeft}>
          <Ionicons 
            name={icon} 
            size={22} 
            color={isActive ? "#bc36ad" : "#334155"} 
          />
          <Text style={[styles.menuItemLabel, isActive && styles.menuItemLabelActive]}>
            {label}
          </Text>
        </View>
        {hasDropdown && (
          <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color="#94a3b8" />
        )}
      </TouchableOpacity>
      
      {hasDropdown && expanded && (
        <View style={styles.dropdownContainer}>
          <TouchableOpacity style={styles.dropdownItem} onPress={() => { onClose(); navigation.navigate('JobsTabs', { screen: 'Jobs', params: { category: 'State Govt' } }); }}>
            <Text style={styles.dropdownLabel}>{t('sidebar.state_govt_jobs')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dropdownItem} onPress={() => { onClose(); navigation.navigate('JobsTabs', { screen: 'Jobs', params: { category: 'Central Govt' } }); }}>
            <Text style={styles.dropdownLabel}>{t('sidebar.central_govt_jobs')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dropdownItem} onPress={() => { onClose(); navigation.navigate('JobsTabs', { screen: 'Jobs', params: { category: 'Private Jobs' } }); }}>
            <Text style={styles.dropdownLabel}>{t('sidebar.private_jobs')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.backdrop} 
          activeOpacity={1} 
          onPress={onClose} 
        />
        
        <Animated.View 
          style={[
            styles.sidebarContainer,
            { transform: [{ translateX: slideAnim }] }
          ]}
        >
          {/* Header Section with Gradient */}
          <LinearGradient
            colors={['#fdf4ff', '#ffffff']}
            style={styles.headerGradient}
          >
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>
              <View style={styles.headerContent}>
                
                <View style={styles.headerTopRow}>
                  <View style={styles.avatarContainer}>
                    <View style={styles.avatar}>
                      <Ionicons name="person" size={40} color="white" />
                    </View>
                    <View style={styles.avatarGlow} />
                  </View>
                  
                  <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                    <Ionicons name="close" size={20} color="#1e293b" />
                  </TouchableOpacity>
                </View>

                <View style={styles.profileDetails}>
                  <Text style={styles.userName}>{profile.name}</Text>
                  <Text style={styles.userEmail}>{profile.email}</Text>
                  {profile.isVerified && (
                    <View style={styles.verifiedBadge}>
                      <MaterialCommunityIcons name="shield-check" size={12} color="#bc36ad" />
                      <Text style={styles.verifiedText}>{t('sidebar.verified_account')}</Text>
                    </View>
                  )}
                </View>

              </View>
            </SafeAreaView>
          </LinearGradient>

          <ScrollView style={styles.menuContainer} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            <View style={styles.menuSection}>
              <MenuItem 
                icon="home" 
                label={t('navigation.home')} 
                isActive={true}
                onPress={() => { onClose(); navigation.navigate('JobsTabs', { screen: 'Home' }); }} 
              />
              
              <MenuItem 
                icon="briefcase-outline" 
                label={t('navigation.jobs')} 
                hasDropdown 
                expanded={jobsExpanded}
                onPress={() => setJobsExpanded(!jobsExpanded)} 
              />

            </View>

            <View style={styles.divider} />

            <View style={styles.menuSection}>
              <MenuItem 
                icon="headset-outline" 
                label={t('sidebar.help_support')} 
                onPress={() => { onClose(); navigation.navigate('HelpSupport'); }} 
              />
              
              <MenuItem 
                icon="document-text-outline" 
                label={t('sidebar.terms_conditions')} 
                onPress={() => { onClose(); navigation.navigate('TermsConditions'); }} 
              />
              
              <MenuItem 
                icon="shield-checkmark-outline" 
                label={t('sidebar.privacy_policy')} 
                onPress={() => { onClose(); navigation.navigate('PrivacyPolicy'); }} 
              />

              <MenuItem 
                icon="information-circle-outline" 
                label={t('sidebar.about_us')} 
                onPress={() => { onClose(); }} 
              />

              <MenuItem 
                icon="language-outline" 
                label={t('sidebar.change_language')} 
                onPress={() => { onClose(); navigation.navigate('Language'); }} 
              />
            </View>



            {/* Logout Button */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#ef4444" />
              <Text style={styles.logoutText}>{t('sidebar.logout')}</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.versionText}>{t('sidebar.version')} 1.0.0</Text>
              <Text style={styles.footerBrand}>Messent App</Text>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sidebarContainer: {
    width: width * 0.82,
    height: '100%',
    backgroundColor: 'white',
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 10, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 24,
  },
  headerGradient: {
    height: 240,
    borderBottomRightRadius: 40,
  },
  headerContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    position: 'relative',
    marginTop: 10,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#bc36ad',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    borderWidth: 4,
    borderColor: 'white',
  },
  avatarGlow: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#fdf4ff',
    top: -5,
    left: -5,
    zIndex: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginTop: 10,
  },
  profileDetails: {
    marginTop: 20,
  },
  userName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1e293b',
  },
  userEmail: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    marginTop: 2,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf4ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#bc36ad',
    marginLeft: 4,
  },
  menuContainer: {
    flex: 1,
    paddingTop: 10,
  },
  menuSection: {
    paddingHorizontal: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 4,
  },
  menuItemActive: {
    backgroundColor: '#fdf4ff',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuItemLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
  },
  menuItemLabelActive: {
    color: '#bc36ad',
  },
  dropdownContainer: {
    paddingLeft: 46,
    paddingBottom: 10,
  },
  dropdownItem: {
    paddingVertical: 10,
  },
  dropdownLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 16,
    marginHorizontal: 32,
  },
  upgradeCardWrapper: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
  },
  upgradeCard: {
    backgroundColor: '#fdf4ff',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fae8ff',
  },
  upgradeIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  upgradeTextContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 12,
  },
  upgradeTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 2,
  },
  upgradeSub: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
    lineHeight: 16,
  },
  upgradeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#bc36ad',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#fee2e2',
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 30,
  },
  logoutText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 8,
  },
  footer: {
    alignItems: 'center',
  },
  versionText: {
    fontSize: 11,
    color: '#cbd5e1',
    fontWeight: '700',
  },
  footerBrand: {
    fontSize: 13,
    color: '#bc36ad',
    fontWeight: '900',
    marginTop: 4,
    letterSpacing: 0.5,
  },
});
