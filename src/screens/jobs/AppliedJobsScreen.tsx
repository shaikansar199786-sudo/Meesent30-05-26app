import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, StyleSheet, TextInput, ScrollView, Image, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { db, auth } from '@services/firebase';
import { collection, query, getDocs, where, orderBy, doc, getDoc } from 'firebase/firestore';

export default function AppliedJobsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [jobModalVisible, setJobModalVisible] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const q = query(
        collection(db, 'job_applications'),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      
      // Fetch job details for each application and filter for private jobs only
      const appsData = await Promise.all(
        querySnapshot.docs.map(async (applicationDoc) => {
          const appData = { id: applicationDoc.id, ...applicationDoc.data() };
          
          // Fetch job details to get logo and check category
          try {
            const jobDoc = await getDoc(doc(db, 'jobs', appData.jobId));
            if (jobDoc.exists()) {
              const jobData = jobDoc.data();
              // Only include if it's a private job (not Central Govt or State Govt)
              const category = jobData.category || '';
              if (category !== 'Central Govt' && category !== 'State Govt' && 
                  category !== 'Central Government' && category !== 'State Government') {
                return {
                  ...appData,
                  imageUrl: jobData.imageUrl || null,
                  location: jobData.location || 'Remote',
                  jobType: jobData.jobType || 'Full-time'
                };
              }
            }
          } catch (err) {
            console.error("Error fetching job details:", err);
          }
          
          return null;
        })
      );

      // Filter out null values and sort by createdAt
      const filteredApps = appsData
        .filter(app => app !== null)
        .sort((a, b) => {
          const dateA = a.createdAt?.toDate() || new Date(0);
          const dateB = b.createdAt?.toDate() || new Date(0);
          return dateB.getTime() - dateA.getTime();
        });

      setApplications(filteredApps);
    } catch (error) {
      console.error("Error fetching applications:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return { textColor: '#ea580c', bgColor: '#fff7ed' };
      case 'shortlisted': return { textColor: '#16a34a', bgColor: '#f0fdf4' };
      case 'rejected': return { textColor: '#dc2626', bgColor: '#fef2f2' };
      default: return { textColor: '#6b7280', bgColor: '#f9fafb' };
    }
  };

  const handleJobPress = async (jobId: string) => {
    try {
      const jobDoc = await getDoc(doc(db, 'jobs', jobId));
      if (jobDoc.exists()) {
        setSelectedJob({ id: jobId, ...jobDoc.data() });
        setJobModalVisible(true);
      }
    } catch (error) {
      console.error("Error fetching job details:", error);
    }
  };

  const renderAppItem = ({ item }: any) => {
    const status = item.status || 'Applied';
    const statusColors = getStatusColor(status);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleJobPress(item.jobId)}
        activeOpacity={0.7}
      >
        <View style={styles.cardLeft}>
          <View style={styles.cardLogoContainer}>
            <View style={styles.cardLogoInner}>
              {item.imageUrl ? (
                <Image source={{ uri: item.imageUrl }} style={styles.fullImage} resizeMode="cover" />
              ) : (
                <MaterialCommunityIcons name="bank" size={24} color="#bc36ad" />
              )}
            </View>
          </View>
        </View>
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={styles.jobTitle}>{item.title}</Text>
            <TouchableOpacity style={styles.menuButton}>
              <Ionicons name="ellipsis-vertical" size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>
          <Text style={styles.companyName}>{item.company}</Text>
          <View style={styles.cardMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={14} color="#94a3b8" />
              <Text style={styles.metaText}>{item.location || 'Remote'}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={14} color="#94a3b8" />
              <Text style={styles.metaText}>{item.createdAt ? new Date(item.createdAt.toDate()).toLocaleDateString() : 'N/A'}</Text>
            </View>
          </View>
          <View style={styles.cardFooter}>
            <View style={[styles.jobTypeBadge, { backgroundColor: '#f0f9ff' }]}>
              <Text style={[styles.jobTypeText, { color: '#0ea5e9' }]}>{item.jobType || 'Full-time'}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusColors.bgColor }]}>
              <Text style={[styles.statusText, { color: statusColors.textColor }]}>{status}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.brandName}>Meesent</Text>
            <Text style={styles.subtitle}>Job Applications</Text>
          </View>
        </View>
        
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#94a3b8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search applications..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity style={styles.filterButton}>
            <Ionicons name="options-outline" size={20} color="#bc36ad" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#bc36ad" />
        </View>
      ) : (
        <FlatList
          data={applications}
          renderItem={renderAppItem}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 100 + insets.bottom }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📄</Text>
              <Text style={styles.emptyTitle}>No Applications Yet</Text>
              <Text style={styles.emptyDescription}>
                You haven't applied to any private jobs yet
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Home')}
                style={styles.ctaButton}
              >
                <Text style={styles.ctaButtonText}>Find Jobs</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Job Detail Modal */}
      <Modal
        visible={jobModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setJobModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Drag Indicator */}
            <View style={styles.dragIndicatorContainer}>
              <View style={styles.dragIndicator} />
            </View>
            
            {/* Close Button */}
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setJobModalVisible(false)}>
              <Ionicons name="close" size={24} color="#1e293b" />
            </TouchableOpacity>
            
            {selectedJob && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Top Section */}
                <View style={styles.topSection}>
                  <View style={styles.logoContainer}>
                    {selectedJob.imageUrl ? (
                      <Image source={{ uri: selectedJob.imageUrl }} style={styles.companyLogo} />
                    ) : (
                      <LinearGradient colors={['#bc36ad', '#9d2d91']} style={styles.logoGradient}>
                        <MaterialCommunityIcons name="bank" size={32} color="#fff" />
                      </LinearGradient>
                    )}
                  </View>
                  
                  <Text style={styles.modalJobTitle}>{selectedJob.title}</Text>
                  <Text style={styles.modalCompanyName}>{selectedJob.company}</Text>
                  
                  <View style={styles.statusRow}>
                    <View style={[styles.modalStatusBadge, { backgroundColor: getStatusColor(selectedJob.status || 'Applied').bgColor }]}>
                      <Text style={[styles.modalStatusText, { color: getStatusColor(selectedJob.status || 'Applied').textColor }]}>
                        {selectedJob.status || 'Applied'}
                      </Text>
                    </View>
                    <View style={styles.dateBadge}>
                      <Ionicons name="calendar-outline" size={14} color="#64748b" />
                      <Text style={styles.dateText}>
                        {selectedJob.createdAt ? new Date(selectedJob.createdAt.toDate()).toLocaleDateString() : 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>
                
                {/* Info Cards Section */}
                <View style={styles.infoCardsRow}>
                  <View style={styles.infoCard}>
                    <View style={styles.infoIconBg}>
                      <Ionicons name="location-outline" size={20} color="#bc36ad" />
                    </View>
                    <Text style={styles.infoCardLabel}>Location</Text>
                    <Text style={styles.infoCardValue}>{selectedJob.location || 'Remote'}</Text>
                  </View>
                  
                  <View style={styles.infoCard}>
                    <View style={styles.infoIconBg}>
                      <Ionicons name="briefcase-outline" size={20} color="#0ea5e9" />
                    </View>
                    <Text style={styles.infoCardLabel}>Job Type</Text>
                    <Text style={styles.infoCardValue}>{selectedJob.jobType || 'Full-time'}</Text>
                  </View>
                  
                  <View style={styles.infoCard}>
                    <View style={styles.infoIconBg}>
                      <Ionicons name="cash-outline" size={20} color="#10b981" />
                    </View>
                    <Text style={styles.infoCardLabel}>Salary</Text>
                    <Text style={styles.infoCardValue}>{selectedJob.salary || 'N/A'}</Text>
                  </View>
                  
                  <View style={styles.infoCard}>
                    <View style={styles.infoIconBg}>
                      <Ionicons name="business-outline" size={20} color="#f59e0b" />
                    </View>
                    <Text style={styles.infoCardLabel}>Company</Text>
                    <Text style={styles.infoCardValue}>{selectedJob.company || 'N/A'}</Text>
                  </View>
                </View>
                
                {/* Company Section */}
                <View style={styles.companySection}>
                  <View style={styles.companyCard}>
                    <View style={styles.companyCardHeader}>
                      {selectedJob.imageUrl ? (
                        <Image source={{ uri: selectedJob.imageUrl }} style={styles.companyCardLogo} />
                      ) : (
                        <LinearGradient colors={['#bc36ad', '#9d2d91']} style={styles.companyCardLogo}>
                          <MaterialCommunityIcons name="bank" size={24} color="#fff" />
                        </LinearGradient>
                      )}
                      <View style={styles.companyCardInfo}>
                        <Text style={styles.companyCardName}>{selectedJob.company}</Text>
                        <Text style={styles.companyCardLocation}>{selectedJob.location || 'Remote'}</Text>
                      </View>
                    </View>
                    
                    <Text style={styles.companyDescription}>
                      Leading company in the industry with a strong commitment to innovation and employee growth.
                    </Text>
                    
                    {/* Company Stats */}
                    <View style={styles.companyStats}>
                      <View style={styles.statItem}>
                        <Text style={styles.statValue}>2015</Text>
                        <Text style={styles.statLabel}>Founded</Text>
                      </View>
                      <View style={styles.statDivider} />
                      <View style={styles.statItem}>
                        <Text style={styles.statValue}>500+</Text>
                        <Text style={styles.statLabel}>Employees</Text>
                      </View>
                      <View style={styles.statDivider} />
                      <View style={styles.statItem}>
                        <Text style={styles.statValue}>4.5</Text>
                        <Text style={styles.statLabel}>Rating</Text>
                      </View>
                    </View>
                    
                    <TouchableOpacity style={styles.viewCompanyBtn}>
                      <Text style={styles.viewCompanyBtnText}>View Company</Text>
                      <Ionicons name="chevron-forward" size={16} color="#bc36ad" />
                    </TouchableOpacity>
                  </View>
                </View>
                
                {/* Description Section */}
                <View style={styles.descriptionSection}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="document-text-outline" size={20} color="#bc36ad" />
                    <Text style={styles.sectionTitle}>Job Description</Text>
                  </View>
                  <Text style={styles.descriptionText}>{selectedJob.description || 'No description available'}</Text>
                </View>
                
                {/* Requirements Section */}
                <View style={styles.descriptionSection}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#bc36ad" />
                    <Text style={styles.sectionTitle}>Requirements</Text>
                  </View>
                  <Text style={styles.descriptionText}>{selectedJob.requirements || 'No requirements specified'}</Text>
                </View>
                
                {/* Bottom Button */}
                <TouchableOpacity 
                  style={styles.bottomButton}
                  onPress={() => setJobModalVisible(false)}
                >
                  <LinearGradient colors={['#bc36ad', '#9d2d91']} style={styles.bottomButtonGradient}>
                    <Text style={styles.bottomButtonText}>Close</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F8FC',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
  },
  headerTop: {
    marginBottom: 16,
  },
  brandName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#bc36ad',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F8FC',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
  },
  filterButton: {
    marginLeft: 12,
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginBottom: 16,
    padding: 16,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardLeft: {
    marginRight: 14,
  },
  cardLogoContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardLogoInner: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    overflow: 'hidden',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  logoImage: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
  },
  iconGradient: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    flex: 1,
    marginRight: 8,
  },
  menuButton: {
    padding: 4,
  },
  companyName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#bc36ad',
    marginBottom: 10,
  },
  cardMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jobTypeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  jobTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
  },
  ctaButton: {
    backgroundColor: '#bc36ad',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 9999,
    marginTop: 24,
  },
  ctaButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: '92%',
    paddingBottom: 20,
  },
  dragIndicatorContainer: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  dragIndicator: {
    width: 40,
    height: 4,
    backgroundColor: '#cbd5e1',
    borderRadius: 2,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 20,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  modalBody: {
    paddingHorizontal: 20,
  },
  // Top Section
  topSection: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 24,
  },
  logoContainer: {
    marginBottom: 16,
  },
  companyLogo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalJobTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalCompanyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#bc36ad',
    marginBottom: 16,
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalStatusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  modalStatusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  // Info Cards
  infoCardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  infoIconBg: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  infoCardLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  infoCardValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  // Company Section
  companySection: {
    marginBottom: 24,
  },
  companyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  companyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  companyCardLogo: {
    width: 56,
    height: 56,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  companyCardInfo: {
    flex: 1,
  },
  companyCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  companyCardLocation: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
  },
  companyDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 16,
  },
  companyStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 12,
  },
  viewCompanyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#faf5ff',
    borderRadius: 12,
    gap: 8,
  },
  viewCompanyBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#bc36ad',
  },
  // Description Section
  descriptionSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  descriptionText: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 22,
  },
  // Bottom Button
  bottomButton: {
    marginBottom: 20,
  },
  bottomButtonGradient: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  bottomButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
});
