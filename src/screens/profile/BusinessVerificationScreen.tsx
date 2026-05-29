import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';

export default function BusinessVerificationScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [isGenuineVerification, setIsGenuineVerification] = useState(false);

  const handlePurchase = () => {
    Alert.alert(
      'Business Verification',
      'Get verified badge • Build trust • Higher ranking\n\nPrice: ₹199/month',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Purchase Now', 
          onPress: () => {
            setIsGenuineVerification(true);
            Toast.show({
              type: 'success',
              text1: 'Verification Purchased',
              text2: 'Your business verification is now active!'
            });
            setTimeout(() => navigation.goBack(), 1500);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Business Verification</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
          
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.iconContainer}>
              <LinearGradient colors={['#bc36ad', '#8b2680']} style={styles.iconGradient}>
                <Ionicons name="shield-checkmark" size={50} color="white" />
              </LinearGradient>
            </View>
            <Text style={styles.heroTitle}>Get Your Business Verified</Text>
            <Text style={styles.heroSubtitle}>
              Build trust with customers and stand out from the competition
            </Text>
          </View>

          {/* Benefits Section */}
          <View style={styles.benefitsContainer}>
            <Text style={styles.sectionTitle}>Benefits</Text>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#dcfce7' }]}>
                <Ionicons name="shield-checkmark" size={24} color="#10b981" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Verified Badge</Text>
                <Text style={styles.benefitSub}>Display a trusted verification badge on your business profile</Text>
              </View>
            </View>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#fef3c7' }]}>
                <Ionicons name="star" size={24} color="#f59e0b" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Build Customer Trust</Text>
                <Text style={styles.benefitSub}>Customers trust verified businesses more</Text>
              </View>
            </View>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#dbeafe' }]}>
                <Ionicons name="trending-up" size={24} color="#3b82f6" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Higher Ranking</Text>
                <Text style={styles.benefitSub}>Appear higher in customer search results</Text>
              </View>
            </View>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#fdf4ff' }]}>
                <Ionicons name="flash" size={24} color="#bc36ad" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Priority Leads</Text>
                <Text style={styles.benefitSub}>Get priority access to customer inquiries</Text>
              </View>
            </View>
          </View>

          {/* Pricing Card */}
          <View style={styles.pricingCard}>
            <View style={styles.pricingHeader}>
              <Text style={styles.pricingTitle}>Monthly Plan</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text style={styles.pricingPrice}>₹199</Text>
                <Text style={styles.pricingPeriod}>/month</Text>
              </View>
            </View>
            <View style={styles.pricingFeatures}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={styles.featureText}>Verified Badge</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={styles.featureText}>Business Boost</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={styles.featureText}>Priority Support</Text>
              </View>
            </View>
          </View>

        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.purchaseBtn} 
            activeOpacity={0.8} 
            onPress={handlePurchase}
          >
            <LinearGradient 
              colors={['#bc36ad', '#8b2680']} 
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={styles.purchaseBtnGradient}
            >
              <Ionicons name="shield-checkmark" size={20} color="white" />
              <Text style={styles.purchaseBtnText}>Get Verified - ₹199/month</Text>
            </LinearGradient>
          </TouchableOpacity>
          <Text style={styles.secureText}>
            <Ionicons name="lock-closed" size={12} color="#94a3b8" /> Secure Payment
          </Text>
        </View>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1e293b',
  },
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 30,
  },
  iconContainer: {
    marginBottom: 20,
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  iconGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  benefitsContainer: {
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 20,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  benefitIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  benefitTextContent: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  benefitSub: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    lineHeight: 18,
  },
  pricingCard: {
    marginHorizontal: 24,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    padding: 24,
    borderWidth: 2,
    borderColor: '#bc36ad',
  },
  pricingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  pricingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
  },
  pricingPrice: {
    fontSize: 28,
    fontWeight: '900',
    color: '#bc36ad',
  },
  pricingPeriod: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  pricingFeatures: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    alignItems: 'center',
  },
  purchaseBtn: {
    width: '100%',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
    marginBottom: 10,
  },
  purchaseBtnGradient: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 20,
    gap: 10,
  },
  purchaseBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  secureText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
});
