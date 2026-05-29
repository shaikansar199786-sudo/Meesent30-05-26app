import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function TermsConditionsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Terms & Conditions</Text>
        </View>

        <ScrollView contentContainerStyle={{ ...styles.scrollContent, paddingBottom: 40 + insets.bottom }} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.lastUpdated}>Last Updated: May 2026</Text>
            
            <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
            <Text style={styles.paragraph}>
              By accessing and using Meesnet, you accept and agree to be bound by the terms and provision of this agreement.
            </Text>

            <Text style={styles.sectionTitle}>2. Service Modifications</Text>
            <Text style={styles.paragraph}>
              Meesnet reserves the right to modify or discontinue, temporarily or permanently, the service (or any part thereof) with or without notice.
            </Text>

            <Text style={styles.sectionTitle}>3. User Registration and Account</Text>
            <Text style={styles.paragraph}>
              You must provide accurate, current, and complete information during the registration process. You are responsible for safeguarding the password that you use to access the service and for any activities or actions under your password.
            </Text>

            <Text style={styles.sectionTitle}>4. Vendor Responsibilities</Text>
            <Text style={styles.paragraph}>
              Vendors agree to provide accurate descriptions of their services and products. Any fraudulent activity or failure to deliver promised services may result in account termination.
            </Text>

            <Text style={styles.sectionTitle}>5. Limitation of Liability</Text>
            <Text style={styles.paragraph}>
              In no event shall Meesnet, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the Service.
            </Text>

            <Text style={styles.sectionTitle}>6. Governing Law</Text>
            <Text style={styles.paragraph}>
              These Terms shall be governed and construed in accordance with the laws of the jurisdiction, without regard to its conflict of law provisions.
            </Text>

            <View style={styles.contactBox}>
               <Text style={styles.contactBoxTitle}>Have questions about our Terms?</Text>
               <Text style={styles.contactBoxText}>Our support team is here to help you understand your rights and responsibilities.</Text>
               <TouchableOpacity style={styles.contactBtn} onPress={() => navigation.navigate('HelpSupport')}>
                  <Text style={styles.contactBtnText}>Contact Support</Text>
               </TouchableOpacity>
            </View>

          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  lastUpdated: { fontSize: 11, color: '#94a3b8', fontWeight: '800', textTransform: 'uppercase', marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1e293b', marginTop: 10, marginBottom: 12 },
  paragraph: { fontSize: 13, color: '#475569', lineHeight: 22, fontWeight: '500', marginBottom: 20 },
  contactBox: {
     marginTop: 20,
     backgroundColor: '#fdf4ff',
     padding: 20,
     borderRadius: 16,
     alignItems: 'center',
     borderWidth: 1,
     borderColor: '#fae8ff'
  },
  contactBoxTitle: { fontSize: 14, fontWeight: '800', color: '#bc36ad', marginBottom: 6 },
  contactBoxText: { fontSize: 12, color: '#64748b', fontWeight: '500', textAlign: 'center', marginBottom: 15 },
  contactBtn: { backgroundColor: '#bc36ad', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  contactBtnText: { color: 'white', fontSize: 12, fontWeight: '800' }
});
