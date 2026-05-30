import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Linking,
  ScrollView,
  Dimensions,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');

export default function BusinessListScreen({ route, navigation }: any) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { category = '', subCategory = '' } = route?.params || {};
  const safeCategory = String(category || '');
  const safeSubCategory = String(subCategory || '');
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [filteredBusinesses, setFilteredBusinesses] = useState<any[]>([]);

  const fetchBrands = async () => {
    try {
      console.log('Fetching brands for:', { safeCategory, safeSubCategory });
      
      // Try to fetch by category ID first
      let q = query(
        collection(db, 'brands'),
        where('category', '==', safeCategory),
        where('subCategory', '==', safeSubCategory)
      );
      
      let querySnapshot = await getDocs(q);
      let docs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // If no results, try by categoryName
      if (docs.length === 0) {
        console.log('No brands found by category ID, trying categoryName');
        q = query(
          collection(db, 'brands'),
          where('categoryName', '==', safeCategory),
          where('subCategory', '==', safeSubCategory)
        );
        querySnapshot = await getDocs(q);
        docs = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      }
      
      // If still no results, try fetching all brands for debugging
      if (docs.length === 0) {
        console.log('No brands found by categoryName, fetching all brands for debugging');
        q = query(collection(db, 'brands'));
        querySnapshot = await getDocs(q);
        const allBrands = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        console.log('All brands in database:', allBrands);
        
        // Filter manually by subCategory (more lenient)
        docs = allBrands.filter(brand => 
          brand.subCategory === safeSubCategory
        );
      }
      
      setBrands(docs);
      console.log('Fetched brands:', docs);
    } catch (error) {
      console.error("Error fetching brands: ", error);
    }
  };

  useEffect(() => {
    fetchBusinesses();
    fetchBrands();
  }, [category, subCategory]);

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const currentUserId = auth.currentUser?.uid;
      const q = query(
        collection(db, 'vendors'),
        where('category', '==', safeCategory),
        where('subCategory', '==', safeSubCategory)
      );

      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter((biz: any) => {
          // Show all businesses that are publicly visible (including pending verification)
          return biz.publiclyVisible === true || biz.ownerId === currentUserId;
        })
        .sort((a: any, b: any) => {
           const scoreA = (a.plan === 'growth' ? 2 : 0) + (a.isBoosted ? 1 : 0);
           const scoreB = (b.plan === 'growth' ? 2 : 0) + (b.isBoosted ? 1 : 0);
           
           if (scoreA !== scoreB) return scoreB - scoreA;
           return (b.rating || 0) - (a.rating || 0);
        });
        
      setBusinesses(docs);
      setFilteredBusinesses(docs);
    } catch (error: any) {
      console.error("Error fetching businesses: ", error);
      const message = typeof error?.message === 'string' ? error.message : String(error);
      Toast.show({
        type: 'error',
        text1: 'Query Error',
        text2: message.includes('index')
          ? 'Firestore index required. Check console for link.'
          : message
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const handleWhatsApp = (phone: string) => {
    Linking.openURL(`whatsapp://send?phone=${phone}`);
  };

  const handleMapRedirect = () => {
    const defaultQuery = safeSubCategory || safeCategory || 'Businesses';
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(defaultQuery)}`);
  };

  const handleBrandSelect = (brandName: string) => {
    setSelectedBrand(brandName);
    setShowBrandModal(false);
    
    if (brandName === '') {
      setFilteredBusinesses(businesses);
    } else {
      const filtered = businesses.filter((biz: any) => biz.brand === brandName);
      setFilteredBusinesses(filtered);
    }
  };

  const renderBusinessCard = ({ item }: { item: any }) => {
    const closingTime = typeof item.timings === 'string'
      ? item.timings.split(' - ')[1] || '9:00 pm'
      : '9:00 pm';
    const subKey = safeSubCategory.toLowerCase()
      .replace(/ & /g, '_')
      .replace(/ \/ /g, '_')
      .replace(/ /g, '_')
      .replace(/-/g, '_')
      .replace(/[^a-z0-9_]/g, '');
    const translatedSub = t(`subcategories.${subKey}`);
    const displaySub = translatedSub === `subcategories.${subKey}` ? safeSubCategory : translatedSub;
    return (
      <View style={styles.compactCard}>
        {/* Left Side - Logo and Action Buttons */}
        <View style={styles.compactLeftSide}>
          <TouchableOpacity 
            activeOpacity={0.95}
            onPress={() => navigation.navigate('ServiceDetail', { service: item })}
          >
            <Image 
              source={{ uri: item.image || `https://picsum.photos/seed/${item.id}1/400/300` }} 
              style={styles.compactLogo} 
            />
          </TouchableOpacity>
          
          {/* Action Buttons */}
          <View style={styles.compactActionButtons}>
            <TouchableOpacity 
              style={styles.compactActionButton}
              onPress={() => handleCall(item.phone)}
            >
              <Ionicons name="call" size={18} color="#2563eb" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.compactActionButton}
              onPress={() => handleWhatsApp(item.phone)}
            >
              <Ionicons name="logo-whatsapp" size={18} color="#10b981" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.compactActionButton}
              onPress={handleMapRedirect}
            >
              <Ionicons name="navigate" size={18} color="#f59e0b" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Right Side - Information */}
        <TouchableOpacity 
          style={styles.compactRightSide}
          activeOpacity={0.95}
          onPress={() => navigation.navigate('ServiceDetail', { service: item })}
        >
          {/* Verification / Badges Row */}
          <View style={styles.compactBadgeRow}>
            {item.tookVerification ? (
              <View style={styles.genuineTextBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#10b981" />
                <Text style={styles.genuineTextBadgeText}>Genuine Verified</Text>
              </View>
            ) : (
              <View style={styles.verifiedTextBadge}>
                <Ionicons name="checkmark-circle" size={12} color="#3b82f6" />
                <Text style={styles.verifiedTextBadgeText}>Verified</Text>
              </View>
            )}
          </View>

          {/* Title Row */}
          <View style={styles.compactTitleRow}>
            <View style={styles.thumbsUpIconBox}>
              <Ionicons name="thumbs-up" size={10} color="white" />
            </View>
            <Text style={styles.compactCardTitle} numberOfLines={1}>{item.businessName}</Text>
          </View>

          {/* Green Rating Block Row */}
          <View style={styles.compactRatingRow}>
            <View style={styles.greenRatingBox}>
              <Text style={styles.greenRatingValue}>{item.rating ? Number(item.rating).toFixed(1) : '5.0'}</Text>
              <Ionicons name="star" size={8} color="white" />
            </View>
            <Text style={styles.ratingCountText}>{item.reviewsCount || 0} {item.reviewsCount === 1 ? 'Rating' : 'Ratings'}</Text>
          </View>

          {/* Address / Distance */}
          <Text style={styles.compactAddressText}>{String(item.location || '').split(',')[0] || 'Local Area'} - 800 mts</Text>

          {/* Availability Status */}
          <View style={styles.compactAvailRow}>
            <Text style={styles.availableText}>Available</Text>
            <Text style={styles.untilText}> until {closingTime}</Text>
          </View>

          {/* Subservice Checkmarks */}
          <View style={styles.compactCheckmarksRow}>
            <View style={styles.checkmarkItem}>
              <Ionicons name="checkmark-circle" size={12} color="#22c55e" />
              <Text style={styles.checkmarkText}>{displaySub}</Text>
            </View>
            <View style={styles.checkmarkItem}>
              <Ionicons name="checkmark-circle" size={12} color="#22c55e" />
              <Text style={styles.checkmarkText}>Certified Safe</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }} edges={['top']}>
        
        {/* 1. Header with search, back and share buttons */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          
          <View style={styles.searchBarContainer}>
            <Ionicons name="search" size={18} color="#94a3b8" style={styles.searchIcon} />
            <View style={styles.searchTextContainer}>
              <Text style={styles.searchTitleText}>{subCategory || category || 'Search'}</Text>
              <Text style={styles.searchSubtitleText}>Athidi Grand</Text>
            </View>
            <Ionicons name="mic" size={18} color="#3b82f6" style={styles.micIcon} />
          </View>
          
          <TouchableOpacity style={styles.shareBtn} onPress={() => {
            Alert.alert("Share", "Sharing these services with your friends!");
          }}>
            <Ionicons name="share-social-outline" size={22} color="#1e293b" />
          </TouchableOpacity>
        </View>

        {/* 2. Scrollable Filters list */}
        <View style={styles.filtersWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScrollContent}>
            <TouchableOpacity style={styles.filterIconButton}>
              <Ionicons name="options-outline" size={16} color="#1e293b" />
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.filterDropdownButton, { backgroundColor: '#f1f5f9' }]}>
              <Text style={styles.filterDropdownText}>{category || 'Options'} ▾</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.filterDropdownButton}>
              <Text style={styles.filterDropdownText}>Sort by ▾</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.filterDropdownButton}>
              <Text style={styles.filterDropdownText}>Area ▾</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.filterDropdownButton}>
              <Text style={styles.filterDropdownText}>Rating ▾</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filterDropdownButton, selectedBrand ? { backgroundColor: '#f1f5f9' } : null]}
              onPress={() => setShowBrandModal(true)}
            >
              <Text style={styles.filterDropdownText}>{selectedBrand || 'Brand'} ▾</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* 3. Results count */}
        <View style={styles.resultCountRow}>
          <Text style={styles.resultCountText}>{filteredBusinesses.length} Results for your search</Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        ) : filteredBusinesses.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="business-outline" size={60} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>{t('business_list.no_businesses')}</Text>
            <Text style={styles.emptyDesc}>{t('business_list.no_businesses_desc')}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredBusinesses}
            keyExtractor={item => item.id}
            renderItem={renderBusinessCard}
            contentContainerStyle={{ ...styles.listPadding, paddingBottom: 80 + insets.bottom }}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* 4. Floating MAP Button */}
        <TouchableOpacity style={styles.floatingMapButton} onPress={handleMapRedirect}>
          <Text style={styles.floatingMapButtonText}>MAP </Text>
          <Ionicons name="map-outline" size={14} color="white" />
        </TouchableOpacity>

        {/* Brand Modal */}
        <Modal
          visible={showBrandModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowBrandModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowBrandModal(false)}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Brand</Text>
                <TouchableOpacity onPress={() => setShowBrandModal(false)}>
                  <Ionicons name="close" size={24} color="#1e293b" />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalBody}>
                <TouchableOpacity
                  style={[styles.brandOption, !selectedBrand && styles.brandOptionSelected]}
                  onPress={() => handleBrandSelect('')}
                >
                  <Text style={[styles.brandOptionText, !selectedBrand && styles.brandOptionTextSelected]}>
                    All Brands
                  </Text>
                  {!selectedBrand && <Ionicons name="checkmark" size={20} color="#3b82f6" />}
                </TouchableOpacity>
                
                {brands.map((brand) => (
                  <TouchableOpacity
                    key={brand.id}
                    style={[styles.brandOption, selectedBrand === brand.brandName && styles.brandOptionSelected]}
                    onPress={() => handleBrandSelect(brand.brandName)}
                  >
                    <Text style={[styles.brandOptionText, selectedBrand === brand.brandName && styles.brandOptionTextSelected]}>
                      {brand.brandName}
                    </Text>
                    {selectedBrand === brand.brandName && <Ionicons name="checkmark" size={20} color="#3b82f6" />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  
  // Header
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 10
  },
  backBtn: { padding: 4 },
  searchBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 30,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  searchIcon: { marginRight: 8 },
  searchTextContainer: { flex: 1 },
  searchTitleText: { fontSize: 13, fontWeight: 'bold', color: '#1e293b' },
  searchSubtitleText: { fontSize: 10, color: '#64748b', marginTop: 1 },
  micIcon: { marginLeft: 8 },
  shareBtn: { padding: 6 },

  // Filters Scroll
  filtersWrapper: {
    backgroundColor: 'white',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  filtersScrollContent: {
    paddingHorizontal: 15,
    gap: 8,
    alignItems: 'center'
  },
  filterIconButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  filterDropdownButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  filterDropdownText: { fontSize: 12, fontWeight: '600', color: '#475569' },

  // Result Count Row
  resultCountRow: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#fff'
  },
  resultCountText: { fontSize: 14, fontWeight: '800', color: '#1e293b' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#475569', marginTop: 15 },
  emptyDesc: { fontSize: 13, color: '#94a3b8', textAlign: 'center', marginTop: 8 },
  listPadding: { paddingBottom: 80 },

  // Card UI
  card: {
    backgroundColor: 'white',
    marginBottom: 10,
    borderBottomWidth: 6,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 15
  },
  
  // Compact Card Styles
  compactCard: {
    backgroundColor: 'white',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    flexDirection: 'row',
    padding: 18,
  },
  compactLeftSide: {
    width: 110,
    marginRight: 16,
  },
  compactLogo: {
    width: 110,
    height: 110,
    borderRadius: 12,
    resizeMode: 'cover',
    marginBottom: 12,
  },
  compactActionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  compactActionButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactRightSide: {
    flex: 1,
    justifyContent: 'space-between',
  },
  compactBadgeRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    marginBottom: 4,
  },
  compactTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  compactCardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#0f172a',
    flex: 1,
  },
  compactRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  compactAddressText: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 4,
  },
  compactAvailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  compactCheckmarksRow: {
    flexDirection: 'row',
    gap: 12,
  },
  
  horizontalImagesScroll: {
    paddingLeft: 15,
    marginBottom: 12
  },
  sideImage: {
    width: 135,
    height: 135,
    borderRadius: 12,
    resizeMode: 'cover'
  },
  cardBody: {
    paddingHorizontal: 15
  },
  cardBadgeRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginBottom: 8
  },
  verifiedTextBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  verifiedTextBadgeText: {
    color: '#3b82f6',
    fontWeight: 'bold',
    fontSize: 12
  },
  topRatedTextBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  topRatedTextBadgeText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 10
  },
  popularTextBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  popularTextBadgeText: {
    color: '#64748b',
    fontWeight: '700',
    fontSize: 10
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8
  },
  thumbsUpIconBox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center'
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0f172a',
    flex: 1
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8
  },
  greenRatingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#16a34a',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4
  },
  greenRatingValue: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12
  },
  ratingCountText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600'
  },
  addressText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 6
  },
  availRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10
  },
  availableText: {
    color: '#16a34a',
    fontWeight: 'bold',
    fontSize: 13
  },
  untilText: {
    color: '#64748b',
    fontSize: 13
  },
  reviewSnippetContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff5f5',
    padding: 10,
    borderRadius: 10,
    gap: 8,
    alignItems: 'center',
    marginBottom: 10
  },
  chatIconBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center'
  },
  reviewSnippetText: {
    flex: 1,
    color: '#e11d48',
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 16
  },
  checkmarksRow: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 12
  },
  checkmarkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  checkmarkText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500'
  },

  // Button Row Actions
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 8
  },
  callNowBtn: {
    flex: 1.2,
    backgroundColor: '#2563eb',
    height: 44,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  callNowBtnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  sendEnquiryBtn: {
    flex: 1.4,
    backgroundColor: 'white',
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendEnquiryBtnText: { color: '#0f172a', fontWeight: 'bold', fontSize: 13 },
  whatsAppActionBtn: {
    flex: 1.2,
    backgroundColor: 'white',
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  whatsAppActionText: { color: '#0f172a', fontWeight: 'bold', fontSize: 13 },

  // Floating MAP
  floatingMapButton: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5
  },
  floatingMapButtonText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  genuineTextBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#10b981'
  },
  genuineTextBadgeText: {
    color: '#166534',
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase'
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  modalBody: {
    padding: 20,
  },
  brandOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: '#f8fafc',
  },
  brandOptionSelected: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  brandOptionText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500',
  },
  brandOptionTextSelected: {
    color: '#3b82f6',
    fontWeight: 'bold',
  },
});
