import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { auth, db } from '../../services/firebase';
import { doc, getDoc, updateDoc, collection, setDoc } from 'firebase/firestore';

export default function VendorManagementDashboard({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [vendorData, setVendorData] = useState<any>(null);
  const businessIdFromRoute = route.params?.businessId;

  useEffect(() => {
    fetchVendorData();
  }, [businessIdFromRoute]);

  const fetchVendorData = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      // Use businessId from route if provided, otherwise get from user doc
      let targetBusinessId = businessIdFromRoute;

      if (!targetBusinessId) {
        // First, get the user document to find the businessId
        const userDocSnap = await getDoc(doc(db, 'users', userId));
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          targetBusinessId = userData.businessId;
        }
      }

      if (targetBusinessId) {
        // Fetch the vendor data using the businessId
        const vendorDocSnap = await getDoc(doc(db, 'vendors', targetBusinessId));
        if (vendorDocSnap.exists()) {
          setVendorData({ id: targetBusinessId, ...vendorDocSnap.data() });
        }
      } else {
        // Fallback to old method for existing users
        const docSnap = await getDoc(doc(db, 'vendors', userId));
        if (docSnap.exists()) {
          setVendorData({ id: userId, ...docSnap.data() });
        }
      }
    } catch (error) {
      console.error("Error fetching vendor:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationPayment = () => {
    Alert.alert(
      "Genuine Verification",
      "Pay ₹199 to get the Genuine Verified Badge for your business.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Pay Now", 
          onPress: async () => {
            try {
              setLoading(true);
              const userId = auth.currentUser?.uid;
              if (userId && vendorData?.id) {
                // Update vendor doc using business ID
                await updateDoc(doc(db, 'vendors', vendorData.id), {
                  tookVerification: true
                });

                // Create a payment history record
                const paymentRef = doc(collection(db, 'payments'));
                await setDoc(paymentRef, {
                  vendorId: vendorData.id,
                  amount: 199,
                  planId: 'verification',
                  planName: 'Genuine Verification',
                  duration: 'Lifetime',
                  status: 'success',
                  transactionId: 'TXN-' + Math.floor(100000 + Math.random() * 900000),
                  createdAt: new Date().toISOString(),
                  paymentMethod: 'UPI / Card'
                });

                setVendorData((prev: any) => ({ ...prev, tookVerification: true }));
                Alert.alert("Success", "Payment successful! Your business is now Verified.");
              }
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Payment failed. Please try again.");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#bc36ad" />
      </View>
    );
  }

  // --- PENDING APPROVAL SCREEN ---
  if (vendorData?.status === 'pending_verification' || vendorData?.status === 'pending_approval') {
    return (
      <View style={styles.pendingContainer}>
        <StatusBar style="dark" />
        <View style={styles.pendingHeader}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="close" size={28} color="#1e293b" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.pendingContent}>
          <View style={styles.pendingIconBox}>
            <Ionicons name="time" size={60} color="#f59e0b" />
          </View>
          <Text style={styles.pendingTitle}>Under Review</Text>
          <Text style={styles.pendingDesc}>
            Your business profile <Text style={{ fontWeight: 'bold' }}>{vendorData?.businessName}</Text> is currently under review by our admin team.
          </Text>
          <Text style={styles.pendingSubDesc}>
            This usually takes 24-48 hours. You will be notified once your business is approved and live!
          </Text>
        </View>
        
        <TouchableOpacity style={styles.pendingActionBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.pendingActionText}>Return Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- ACTIVE DASHBOARD SCREEN (LIST VIEW) ---
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="dark" />
      
      {/* 1. Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={26} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerSubtitle}>MANAGE BUSINESS</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{vendorData?.businessName}</Text>
        </View>
        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>ACTIVE</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        
        {/* 2. Trust Signals & Performance */}
        <View style={styles.trustSignals}>
          <View style={styles.trustItem}>
            <Ionicons name="star" size={20} color="#f59e0b" style={{ marginBottom: 4 }} />
            <Text style={styles.trustValue}>4.8</Text>
            <Text style={styles.trustLabel}>Rating</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Ionicons name={vendorData?.tookVerification ? "shield-checkmark" : "shield"} size={20} color={vendorData?.tookVerification ? "#10b981" : "#94a3b8"} style={{ marginBottom: 4 }} />
            <Text style={[styles.trustValue, { color: vendorData?.tookVerification ? "#1e293b" : "#94a3b8" }]}>
              {vendorData?.tookVerification ? "Verified" : "Unverified"}
            </Text>
            <Text style={styles.trustLabel}>Status</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Ionicons name="eye" size={20} color="#3b82f6" style={{ marginBottom: 4 }} />
            <Text style={styles.trustValue}>1.2k</Text>
            <Text style={styles.trustLabel}>Views</Text>
          </View>
        </View>

        {/* Dynamic Verification / Upgrade Banner */}
        <TouchableOpacity 
          style={styles.boostBanner} 
          onPress={() => {
            if (vendorData?.tookVerification) {
              navigation.navigate('SelectPlan', { isUpgrade: true });
            } else {
              handleVerificationPayment();
            }
          }}
        >
          <LinearGradient 
            colors={vendorData?.tookVerification ? ['#bc36ad', '#8a2b7f'] : ['#10b981', '#059669']} 
            style={styles.boostGradient}
          >
            <View style={styles.boostContent}>
              <Text style={styles.boostTitle}>
                {vendorData?.tookVerification ? 'Upgrade Your Plan' : 'Get Verified Badge!'}
              </Text>
              <Text style={styles.boostSub}>
                {vendorData?.tookVerification ? 'Boost visibility and unlock premium features' : 'Build customer trust with a Genuine Verified symbol'}
              </Text>
              <View style={styles.boostBtn}>
                <Text style={[styles.boostBtnText, { color: vendorData?.tookVerification ? '#bc36ad' : '#10b981' }]}>
                  {vendorData?.tookVerification ? 'VIEW PLANS' : 'GET VERIFIED - ₹199'}
                </Text>
              </View>
            </View>
            <Ionicons 
              name={vendorData?.tookVerification ? "rocket" : "shield-checkmark"} 
              size={80} 
              color="rgba(255,255,255,0.2)" 
              style={styles.boostIcon} 
            />
          </LinearGradient>
        </TouchableOpacity>

        {/* 3. Action List (Line Wise UI) */}
        <View style={styles.listSection}>
          <Text style={styles.sectionHeaderTitle}>BUSINESS MANAGEMENT</Text>
          
          <ActionRow 
            icon="people" 
            title="Leads & Queries" 
            subtitle="Manage your customer enquiries"
            color="#3b82f6"
            badge="12 NEW"
            onPress={() => {}} 
          />
          <ActionRow 
            icon="storefront" 
            title="Edit Business Profile" 
            subtitle="Update details, location & hours"
            color="#bc36ad"
            onPress={() => navigation.navigate('VendorRegistration', { isEditing: true })} 
          />
          <ActionRow 
            icon="images" 
            title="Photos & Videos" 
            subtitle="Showcase your work and premises"
            color="#06b6d4"
            onPress={() => navigation.navigate('BusinessPhotos')} 
          />
          <ActionRow 
            icon="pricetags" 
            title="Product Catalog" 
            subtitle="Add or edit your services/products"
            color="#10b981"
            onPress={() => navigation.navigate('ProductCatalog')} 
          />
          <ActionRow 
            icon="star-half" 
            title="Ratings & Reviews" 
            subtitle="Reply to customer feedback"
            color="#f59e0b"
            onPress={() => {}} 
          />
          
          <Text style={[styles.sectionHeaderTitle, { marginTop: 15 }]}>BILLING & PAYMENTS</Text>
          
          <ActionRow 
            icon="wallet" 
            title="Payments & Subscription" 
            subtitle={vendorData?.planId ? `Active Plan: ${vendorData.planId.toUpperCase()}` : "Manage billing and active plans"}
            color="#6366f1"
            onPress={() => navigation.navigate('SelectPlan', { isUpgrade: true })} 
          />
          <ActionRow 
            icon="receipt" 
            title="Payment History" 
            subtitle="View invoices and past transactions"
            color="#0ea5e9"
            onPress={() => navigation.navigate('PaymentHistory')} 
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Action Row Component
const ActionRow = ({ icon, title, subtitle, color, badge, onPress }: any) => (
  <TouchableOpacity style={styles.actionRow} onPress={onPress}>
    <View style={[styles.actionIconBox, { backgroundColor: color + '15' }]}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <View style={styles.actionContent}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSubtitle}>{subtitle}</Text>
    </View>
    {badge && (
      <View style={styles.actionBadge}>
        <Text style={styles.actionBadgeText}>{badge}</Text>
      </View>
    )}
    <Ionicons name="chevron-forward" size={18} color="#cbd5e1" />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // Pending Screen Styles
  pendingContainer: { flex: 1, backgroundColor: 'white', padding: 20 },
  pendingHeader: { paddingTop: 40, paddingBottom: 20, alignItems: 'flex-start' },
  backBtn: { padding: 10, marginLeft: -10 },
  pendingContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  pendingIconBox: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#fef3c7', justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  pendingTitle: { fontSize: 24, fontWeight: '900', color: '#1e293b', marginBottom: 12 },
  pendingDesc: { fontSize: 15, color: '#475569', textAlign: 'center', lineHeight: 22, marginBottom: 10 },
  pendingSubDesc: { fontSize: 13, color: '#94a3b8', textAlign: 'center', lineHeight: 20 },
  pendingActionBtn: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 30 },
  pendingActionText: { color: '#475569', fontSize: 14, fontWeight: 'bold' },

  // Active Dashboard Styles
  header: {
    backgroundColor: 'white',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitleContainer: { flex: 1 },
  headerSubtitle: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#dcfce7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10b981' },
  statusText: { fontSize: 10, fontWeight: 'bold', color: '#166534' },
  
  trustSignals: {
    flexDirection: 'row',
    backgroundColor: 'white',
    margin: 15,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  trustItem: { flex: 1, alignItems: 'center' },
  trustValue: { fontSize: 16, fontWeight: '900', color: '#1e293b' },
  trustLabel: { fontSize: 10, fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', marginTop: 2 },
  trustDivider: { width: 1, height: '100%', backgroundColor: '#f1f5f9' },
  
  listSection: { paddingHorizontal: 15, marginTop: 10 },
  sectionHeaderTitle: { fontSize: 11, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 15, marginLeft: 5 },
  
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  actionIconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  actionContent: { flex: 1 },
  actionTitle: { fontSize: 15, fontWeight: 'bold', color: '#1e293b', marginBottom: 2 },
  actionSubtitle: { fontSize: 12, color: '#64748b' },
  actionBadge: { backgroundColor: '#ef4444', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginRight: 10 },
  actionBadgeText: { color: 'white', fontSize: 9, fontWeight: 'bold' },

  boostBanner: { margin: 15, borderRadius: 16, overflow: 'hidden', marginTop: 20 },
  boostGradient: { padding: 20, flexDirection: 'row', alignItems: 'center' },
  boostContent: { flex: 1 },
  boostTitle: { color: 'white', fontSize: 18, fontWeight: '900' },
  boostSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '500', marginTop: 4, marginBottom: 15 },
  boostBtn: { backgroundColor: 'white', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, alignSelf: 'flex-start' },
  boostBtnText: { color: '#bc36ad', fontSize: 11, fontWeight: '900' },
  boostIcon: { position: 'absolute', right: -10, bottom: -20 },
});

