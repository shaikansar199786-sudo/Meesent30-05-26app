import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

export default function UpgradeSeekerScreen({ navigation }: any) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [selectedPlan, setSelectedPlan] = useState('weekly'); // 'weekly', 'monthly', 'yearly'

  const handleUpgrade = () => {
    const selectedPlanObj = plans.find(p => p.id === selectedPlan);
    if (!selectedPlanObj) return;

    let basePrice = parseInt(selectedPlanObj.price.replace('₹', ''));
    let total = basePrice;
    
    let message = `Selected Plan: ${selectedPlanObj.name} (${selectedPlanObj.price}${selectedPlanObj.duration})\n`;
    
    message += `\nTotal Amount: ₹${total}\n\nProceed to payment?`;

    Alert.alert(
      'Confirm Premium Upgrade',
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Pay Now', onPress: () => processPayment() }
      ]
    );
  };

  const processPayment = () => {
    Alert.alert('Success', 'Upgrade successful! Your premium benefits are now active.');
    navigation.goBack();
  };

  const plans = [
    {
      id: 'weekly',
      name: 'Weekly Pass',
      price: '₹9',
      duration: '/week',
      popular: false,
    },
    {
      id: 'monthly',
      name: 'Monthly Pass',
      price: '₹29',
      duration: '/month',
      popular: true,
    },
    {
      id: 'yearly',
      name: 'Annual Pass',
      price: '₹199',
      duration: '/year',
      popular: false,
    }
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
          
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.iconContainer}>
              <LinearGradient colors={['#bc36ad', '#8b2680']} style={styles.iconGradient}>
                <MaterialCommunityIcons name="star-shooting" size={40} color="white" />
              </LinearGradient>
            </View>
            <Text style={styles.heroTitle}>Premium for Job Seekers</Text>
            <Text style={styles.heroSubtitle}>
              Unlock exclusive jobs, get hired faster, and stand out from the crowd!
            </Text>
          </View>

          {/* Benefits Section */}
          <View style={styles.benefitsContainer}>
            <Text style={styles.sectionTitle}>What you get</Text>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#fef3c7' }]}>
                <Ionicons name="flash" size={20} color="#f59e0b" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Urgent Recruitment</Text>
                <Text style={styles.benefitSub}>Apply to high-priority jobs that need immediate hiring.</Text>
              </View>
            </View>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#d1fae5' }]}>
                <Ionicons name="cash" size={20} color="#10b981" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>High Salary Jobs</Text>
                <Text style={styles.benefitSub}>Access premium listings with salaries above 20k+.</Text>
              </View>
            </View>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#fdf4ff' }]}>
                <Ionicons name="rocket" size={20} color="#bc36ad" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Fast Response</Text>
                <Text style={styles.benefitSub}>Your application gets pushed to the top of the recruiter's list.</Text>
              </View>
            </View>

            <View style={styles.benefitItem}>
              <View style={[styles.benefitIconBox, { backgroundColor: '#dbeafe' }]}>
                <Ionicons name="document-text" size={20} color="#3b82f6" />
              </View>
              <View style={styles.benefitTextContent}>
                <Text style={styles.benefitTitle}>Show More Applications</Text>
                <Text style={styles.benefitSub}>Send unlimited applications and see who viewed your profile.</Text>
              </View>
            </View>
          </View>

          {/* Pricing Plans */}
          <View style={styles.pricingContainer}>
            <Text style={styles.sectionTitle}>Choose your plan</Text>
            
            <View style={styles.plansRow}>
              {plans.map((plan) => (
                <TouchableOpacity 
                  key={plan.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedPlan(plan.id)}
                  style={[
                    styles.planCard,
                    selectedPlan === plan.id && styles.planCardActive
                  ]}
                >
                  {plan.popular && (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularText}>BEST VALUE</Text>
                    </View>
                  )}
                  <Text style={[styles.planName, selectedPlan === plan.id && styles.planTextActive]}>
                    {plan.name}
                  </Text>
                  <Text style={[styles.planPrice, selectedPlan === plan.id && styles.planTextActive]}>
                    {plan.price}
                  </Text>
                  <Text style={[styles.planDuration, selectedPlan === plan.id && styles.planTextActiveOpacity]}>
                    {plan.duration}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

        </ScrollView>

        {/* Floating Action Button */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.upgradeBtn} activeOpacity={0.8} onPress={handleUpgrade}>
            <LinearGradient 
              colors={['#bc36ad', '#8b2680']} 
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={styles.upgradeBtnGradient}
            >
              <Text style={styles.upgradeBtnText}>Upgrade Now</Text>
              <FontAwesome5 name="crown" size={14} color="white" />
            </LinearGradient>
          </TouchableOpacity>
          <Text style={styles.secureText}>
            <Ionicons name="lock-closed" size={10} color="#94a3b8" /> Secure 1-Click Payment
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
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 120,
  },
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 10,
    marginBottom: 30,
  },
  iconContainer: {
    marginBottom: 16,
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
    paddingHorizontal: 10,
  },
  benefitsContainer: {
    paddingHorizontal: 24,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  benefitIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  benefitTextContent: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 2,
  },
  benefitSub: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    lineHeight: 18,
  },
  pricingContainer: {
    paddingHorizontal: 24,
  },
  plansRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  planCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#f1f5f9',
    position: 'relative',
  },
  planCardActive: {
    backgroundColor: '#bc36ad',
    borderColor: '#bc36ad',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  popularText: {
    fontSize: 8,
    color: 'white',
    fontWeight: '900',
  },
  planName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
    marginTop: 4,
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1e293b',
  },
  planDuration: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
    marginTop: 2,
  },
  planTextActive: {
    color: 'white',
  },
  planTextActiveOpacity: {
    color: 'rgba(255,255,255,0.8)',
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
  upgradeBtn: {
    width: '100%',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
    marginBottom: 10,
  },
  upgradeBtnGradient: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 20,
  },
  upgradeBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '900',
    marginRight: 8,
    letterSpacing: 0.5,
  },
  secureText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  featureGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureText: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
  }
});
