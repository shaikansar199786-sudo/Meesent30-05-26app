import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function PrivacyPolicyScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Privacy Policy</Text>
        </View>

        <ScrollView contentContainerStyle={{ ...styles.scrollContent, paddingBottom: 40 + insets.bottom }} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.lastUpdated}>Last Updated: May 2026</Text>
            
            <Text style={styles.sectionTitle}>1. Introduction</Text>
            <Text style={styles.paragraph}>
              Welcome to Meesnet. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you as to how we look after your personal data when you visit our application and tell you about your privacy rights.
            </Text>

            <Text style={styles.sectionTitle}>2. The Data We Collect</Text>
            <Text style={styles.paragraph}>
              We may collect, use, store and transfer different kinds of personal data about you which we have grouped together as follows:
            </Text>
            <View style={styles.bulletList}>
              <View style={styles.bulletItem}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}><Text style={styles.boldText}>Identity Data:</Text> includes first name, last name, username or similar identifier.</Text>
              </View>
              <View style={styles.bulletItem}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}><Text style={styles.boldText}>Contact Data:</Text> includes billing address, delivery address, email address and telephone numbers.</Text>
              </View>
              <View style={styles.bulletItem}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}><Text style={styles.boldText}>Transaction Data:</Text> includes details about payments to and from you and other details of products and services you have purchased from us.</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>3. How We Use Your Data</Text>
            <Text style={styles.paragraph}>
              We will only use your personal data when the law allows us to. Most commonly, we will use your personal data to provide our services, process your transactions, manage our relationship with you, and improve our platform.
            </Text>

            <Text style={styles.sectionTitle}>4. Data Security</Text>
            <Text style={styles.paragraph}>
              We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used, or accessed in an unauthorized way, altered, or disclosed.
            </Text>

            <Text style={styles.sectionTitle}>5. Your Legal Rights</Text>
            <Text style={styles.paragraph}>
              Under certain circumstances, you have rights under data protection laws in relation to your personal data, including the right to request access, correction, erasure, restriction, transfer, to object to processing, to portability of data, and (where the lawful ground of processing is consent) to withdraw consent.
            </Text>

            <View style={styles.contactBox}>
               <Text style={styles.contactBoxTitle}>Questions about our Privacy Policy?</Text>
               <Text style={styles.contactBoxText}>If you have any questions, please contact our privacy team.</Text>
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
  bulletList: { marginBottom: 20 },
  bulletItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, paddingRight: 15 },
  bulletDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#bc36ad', marginTop: 8, marginRight: 10 },
  bulletText: { flex: 1, fontSize: 13, color: '#475569', lineHeight: 22, fontWeight: '500' },
  boldText: { fontWeight: '800', color: '#1e293b' },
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
