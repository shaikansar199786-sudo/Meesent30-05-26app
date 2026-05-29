import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { db } from '../../services/firebase';
import { collection, query, orderBy, onSnapshot, where, limit, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { auth } from '../../services/firebase';
import Toast from 'react-native-toast-message';
import { PINCODES } from '../../data/pincodes';
import { Modal, KeyboardAvoidingView, TextInput } from 'react-native';

import JobsSidebar from '../../components/JobsSidebar';
import GradientHeader from '../../components/GradientHeader';

const { width } = Dimensions.get('window');

const JobsHomeScreen = ({ navigation }: any) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [promoBanners, setPromoBanners] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [pincodeAds, setPincodeAds] = useState<any[]>([]);
  const [userPincode, setUserPincode] = useState<string | null>(null);

  // User pincode onboarding modal states
  const [askPincodeVisible, setAskPincodeVisible] = useState(false);
  const [modalPincodeQuery, setModalPincodeQuery] = useState('');
  const [modalPincodeSuggestions, setModalPincodeSuggestions] = useState<any[]>([]);
  const [selectedModalPincode, setSelectedModalPincode] = useState<string | null>(null);
  const [savingPincode, setSavingPincode] = useState(false);

  useEffect(() => {
    if (!modalPincodeQuery) {
      setModalPincodeSuggestions([]);
      return;
    }
    const queryLower = modalPincodeQuery.toLowerCase();
    const filtered = PINCODES.filter(item => 
      item.pincode.startsWith(queryLower) || 
      item.city.toLowerCase().includes(queryLower) ||
      item.area.toLowerCase().includes(queryLower)
    ).slice(0, 5);
    setModalPincodeSuggestions(filtered);
  }, [modalPincodeQuery]);

  const categories = [
    { id: 1, title: t('jobs.private_jobs'), icon: 'globe', color: '#EA580C' },
    { id: 2, title: t('jobs.central_govt'), icon: 'flag', color: '#2563EB' },
    { id: 3, title: t('jobs.state_govt'), icon: 'business', color: '#bc36ad' },
  ];

  const fetchJobs = useCallback(() => {
    setLoading(true);
    // Fetch recent jobs with real-time updates
    const q = query(
      collection(db, 'jobs'),
      limit(30)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allJobs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort in memory to avoid index requirements
      const processedJobs = allJobs
        .filter((j: any) => j.status === 'Active')
        .sort((a: any, b: any) => {
          // Priority 1: User's Pincode Match (Local Jobs first)
          if (userPincode) {
            const aMatch = a.pincode === userPincode;
            const bMatch = b.pincode === userPincode;
            if (aMatch && !bMatch) return -1;
            if (!aMatch && bMatch) return 1;
          }

          // Priority 2: Top Visibility
          if (a.isTopVisibility && !b.isTopVisibility) return -1;
          if (!a.isTopVisibility && b.isTopVisibility) return 1;

          // Priority 3: Date
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
          return dateB - dateA;
        })
        .slice(0, 10);

      setJobs(processedJobs);
      setLoading(false);
      setRefreshing(false);
    }, (error) => {
      console.error("Error fetching jobs:", error);
      setLoading(false);
      setRefreshing(false);
    });

    // Fetch banners
    const bannerQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'Job'),
      where('isActive', '==', true)
    );

    const unsubscribeBanners = onSnapshot(bannerQuery, (snapshot) => {
      const bannerList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setBanners(bannerList);
    });

    return () => {
      unsubscribe();
      unsubscribeBanners();
    };
  }, [userPincode]);

  // Auto-scroll logic for banners is handled below with mergedBanners
  const bannerScrollRef = React.useRef<ScrollView>(null);
  const promoScrollRef = React.useRef<ScrollView>(null);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [activePromoIndex, setActivePromoIndex] = useState(0);

  // Merge Firestore banners + pincode ads into a single carousel
  const mergedBanners = [
    ...banners.map((b: any) => ({ ...b, isAd: false })),
    ...pincodeAds.map((ad: any) => ({ ...ad, isAd: true })),
  ];

  useEffect(() => {
    if (mergedBanners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activeBannerIndex + 1) % mergedBanners.length;
      bannerScrollRef.current?.scrollTo({ x: nextIndex * (width - 40), animated: true });
      setActiveBannerIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeBannerIndex, mergedBanners.length]);

  useEffect(() => {
    if (promoBanners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activePromoIndex + 1) % promoBanners.length;
      promoScrollRef.current?.scrollTo({ x: nextIndex * (width - 40), animated: true });

      setActivePromoIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activePromoIndex, promoBanners]);

  useEffect(() => {
    const unsubscribe = fetchJobs();
    return () => unsubscribe();
  }, [fetchJobs]);

  // Check user pincode from their profile on mount
  useEffect(() => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    const unsubscribeUser = onSnapshot(doc(db, 'users', userId), (userDoc) => {
      if (userDoc.exists()) {
        const data = userDoc.data();
        if (data && data.pincode) {
          setUserPincode(data.pincode);
          setAskPincodeVisible(false);
        } else {
          setAskPincodeVisible(true);
        }
      } else {
        setAskPincodeVisible(true);
      }
    });

    return () => unsubscribeUser();
  }, []);

  // Fetch pincode ads targeted to user's pincode (with multiple pincodes array support)
  useEffect(() => {
    if (!userPincode) {
      setPincodeAds([]);
      return;
    }

    const qAds = query(
      collection(db, 'pincode_ads'),
      where('status', '==', 'active')
    );

    const unsubscribeAds = onSnapshot(qAds, (snapshot) => {
      const adsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];

      // Filter ads matching user's pincode in pincodes (array) or pincode (string)
      const matchedAds = adsList.filter(ad => {
        if (Array.isArray(ad.pincodes)) {
          return ad.pincodes.includes(userPincode);
        }
        return ad.pincode === userPincode;
      });
      
      setPincodeAds(matchedAds.slice(0, 5));
    });

    return () => unsubscribeAds();
  }, [userPincode]);

  const handleSaveUserPincode = async (pincode: string) => {
    if (!pincode || pincode.length !== 6 || !/^\d{6}$/.test(pincode)) {
      Toast.show({ type: 'error', text1: 'Invalid Pincode', text2: 'Please select or enter a valid 6-digit pincode' });
      return;
    }

    setSavingPincode(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      await updateDoc(doc(db, 'users', userId), {
        pincode: pincode,
        updatedAt: serverTimestamp()
      });

      setUserPincode(pincode);
      setAskPincodeVisible(false);
      setModalPincodeQuery('');
      setSelectedModalPincode(null);
      
      Toast.show({ type: 'success', text1: 'Success', text2: 'Pincode updated successfully' });
    } catch (error: any) {
      console.error("Error saving pincode:", error);
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'Failed to save pincode' });
    } finally {
      setSavingPincode(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchJobs();
  }, [fetchJobs]);

  const getStatusBadge = (status: string) => {
    if (status === 'Expired') return { label: t('jobs_list.closed'), color: '#EF4444' };
    if (status === 'Soon') return { label: t('jobs_list.ending_soon'), color: '#F59E0B' };
    return { label: t('jobs_list.active'), color: '#10B981' };
  };
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#dfe9ff" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: 'white' }}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.menuButton} onPress={() => setSidebarVisible(true)} activeOpacity={0.7}>
              <Ionicons name="menu" size={28} color="#1e293b" />
            </TouchableOpacity>
            <View style={styles.headerTextContainer}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.welcomeText}>{t('home.hello')}, {t('home.explorer')} <Text style={{ fontSize: 14 }}>👋</Text></Text>
                <View style={{ marginLeft: 8, backgroundColor: '#2563EB', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                  <Text style={{ fontSize: 10, color: '#fff', fontWeight: 'bold', textTransform: 'uppercase' }}>{i18n.language}</Text>
                </View>
              </View>
              <Text style={styles.headerTitle}>{t('home.find_your')} <Text style={styles.highlightText}>{t('home.dream_job')}</Text></Text>
            </View>
          </View>
          <TouchableOpacity style={styles.actionButton} onPress={() => { }} activeOpacity={0.7}>
            <Ionicons name="heart-outline" size={24} color="#1E293B" />
            <View style={styles.actionDot} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <SafeAreaView style={styles.contentArea} edges={['bottom']}>

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#bc36ad']}
            tintColor="#bc36ad"
          />
        }
      >
        {/* Hero Banner Carousel - includes Firestore banners + pincode ads */}
        <View style={styles.bannerContainer}>
          {mergedBanners.length > 0 ? (
            <ScrollView
              ref={bannerScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(e.nativeEvent.contentOffset.x / (width - 40));
                setActiveBannerIndex(index);
              }}
              style={styles.bannerCarousel}
            >
              {mergedBanners.map((banner: any, index) => (
                <View key={banner.id || index} style={styles.bannerSlide}>
                  <Image
                    source={{ uri: banner.imageUrl }}
                    style={styles.bannerImage}
                    resizeMode="cover"
                  />
                  {/* Gradient overlay with title */}
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.65)']}
                    style={styles.bannerOverlay}
                  >
                    {banner.isAd && (
                      <View style={styles.sponsoredBadge}>
                        <Ionicons name="megaphone" size={10} color="white" />
                        <Text style={styles.sponsoredBadgeText}>SPONSORED</Text>
                      </View>
                    )}
                    {banner.title ? (
                      <Text style={styles.bannerSlideTitle} numberOfLines={2}>{banner.title}</Text>
                    ) : null}
                    {banner.isAd && banner.description ? (
                      <Text style={styles.bannerSlideDesc} numberOfLines={1}>{banner.description}</Text>
                    ) : null}
                  </LinearGradient>
                </View>
              ))}
            </ScrollView>
          ) : (
            <LinearGradient
              colors={['#bc36ad', '#9d2d91', '#8b2a80']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroBanner}
            >
              <View style={styles.bannerCircle} />
              <View style={styles.bannerContent}>
                <View style={styles.bannerBadge}>
                  <MaterialCommunityIcons name="creation" size={10} color="#fff" />
                  <Text style={styles.bannerBadgeText}>{t('jobs.new_jobs_count')}</Text>
                </View>
                <Text style={styles.bannerTitle}>{t('jobs.banner_title')}</Text>
                <Text style={styles.bannerSub}>{t('jobs.banner_sub')}</Text>
              </View>
              <View style={styles.bannerRightSide}>
                <View style={styles.bannerIconGlass}>
                  <MaterialCommunityIcons name="briefcase-check" size={32} color="#fff" />
                </View>
              </View>
            </LinearGradient>
          )}

          {/* Dot indicators */}
          {mergedBanners.length > 1 && (
            <View style={styles.dotRow}>
              {mergedBanners.map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    i === activeBannerIndex ? styles.dotActive : styles.dotInactive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Categories Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('jobs.categories')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryCard}
                onPress={() => navigation.navigate('Jobs', { category: category.title })}
              >
                <View style={styles.categoryIconCircle}>
                  <Ionicons name={category.icon as any} size={18} color={category.color} />
                </View>
                <Text style={styles.categoryTitle}>{category.title}</Text>
                <View style={styles.categoryFooter}>
                  <Text style={styles.jobCountText}>{t('jobs.view_jobs')}</Text>
                  <View style={styles.categoryArrow}>
                    <Ionicons name="arrow-forward" size={10} color="#bc36ad" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Post a Job Section */}
        <View style={styles.postJobWrapper}>
          <View style={styles.postJobSimpleCard}>
            <View style={styles.postJobSimpleTop}>
              <View style={styles.postJobSimpleIcon}>
                <MaterialCommunityIcons name="account-group" size={24} color="#bc36ad" />
              </View>
              <View style={styles.postJobSimpleText}>
                <Text style={styles.postJobSimpleTitle}>{t('jobs.post_job_free')}</Text>
                <Text style={styles.postJobSimpleSub}>{t('jobs.post_job_sub')}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.postJobSimpleBtn}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('PostJob')}
            >
              <Text style={styles.postJobSimpleBtnText}>{t('jobs.post_job_btn')}</Text>
              <Ionicons name="add-circle" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dynamic Promo Banner Area (Jobs Promo) */}
        {promoBanners.length > 0 && (
          <View style={[styles.bannerContainer, { marginTop: 10, marginBottom: 10 }]}>
            <ScrollView
              ref={promoScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(e.nativeEvent.contentOffset.x / (width - 40));
                setActivePromoIndex(index);
              }}
              style={styles.bannerCarousel}
            >
              {promoBanners.map((banner: any, index) => (
                <View key={banner.id || index} style={styles.bannerSlide}>
                  <Image
                    source={{ uri: banner.imageUrl }}
                    style={styles.bannerImage}
                    resizeMode="cover"
                  />
                  {banner.title && (
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.7)']}
                      style={styles.bannerOverlay}
                    >
                      <Text style={styles.bannerSlideTitle}>{banner.title}</Text>
                    </LinearGradient>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Recent Notifications List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home.recent_notifications')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Jobs', { category: 'All Jobs' })}>
              <Text style={styles.viewAllText}>{t('home.view_all')}</Text>
            </TouchableOpacity>
          </View>

          {loading && !refreshing ? (
            <ActivityIndicator size="large" color="#bc36ad" style={{ marginTop: 20 }} />
          ) : jobs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="briefcase-outline" size={50} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>{t('home.no_jobs')}</Text>
            </View>
          ) : (
            jobs.slice(0, 10).map((job) => {
              const badge = getStatusBadge(job.status);
              return (
                <TouchableOpacity
                  key={job.id}
                  activeOpacity={0.7}
                  style={[styles.premiumCard, job.status === 'Expired' && { opacity: 0.7 }]}
                  onPress={() => navigation.navigate('JobDetail', { jobId: job.id })}
                >
                  <View style={styles.cardMain}>
                    <View style={styles.cardLogoContainer}>
                      <View style={styles.cardLogoInner}>
                        {job.imageUrl ? (
                          <Image source={{ uri: job.imageUrl }} style={styles.fullImage} resizeMode="cover" />
                        ) : (
                          <MaterialCommunityIcons name="bank" size={24} color="#bc36ad" />
                        )}
                      </View>
                      {job.isVerified && (
                        <View style={styles.cardVerifiedBadge}>
                          <MaterialCommunityIcons name="check-decagram" size={10} color="#fff" />
                        </View>
                      )}
                    </View>

                    <View style={styles.cardInfo}>
                      <View style={styles.cardTitleRow}>
                        <Text style={styles.cardTitle} numberOfLines={1}>{job.title}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {job.isUrgentHiring && (
                            <View style={{ backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                              <Ionicons name="flash" size={9} color="#d97706" />
                              <Text style={{ fontSize: 8, fontWeight: '900', color: '#d97706' }}>URGENT</Text>
                            </View>
                          )}
                          <View style={[styles.cardTypeChip, { backgroundColor: '#f3e8ff' }]}>
                            <Text style={styles.cardTypeChipText}>{job.type?.split(' ')[0] || 'FT'}</Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.cardCompanyRow}>
                        <Text style={styles.cardCompany} numberOfLines={1}>{job.company}</Text>
                        {badge && (
                          <View style={[styles.cardStatusBadge, { backgroundColor: badge.color + '15' }]}>
                            <Text style={[styles.cardStatusText, { color: badge.color }]}>{badge.label}</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.cardMetaRow}>
                        <View style={styles.cardMetaItem}>
                          <Ionicons name="location-outline" size={12} color="#94a3b8" />
                          <Text style={styles.cardMetaText}>{job.location?.split(',')[0]}</Text>
                        </View>
                        <View style={styles.cardMetaDivider} />
                        <View style={styles.cardMetaItem}>
                          <Ionicons name="briefcase-outline" size={12} color="#94a3b8" />
                          <Text style={styles.cardMetaText}>{job.experience || 'Fresher'}</Text>
                        </View>
                        <View style={styles.cardMetaDivider} />
                        <View style={styles.cardMetaItem}>
                          <Ionicons name="time-outline" size={12} color="#94a3b8" />
                          <Text style={styles.cardMetaText}>{job.lastDate ? 'Soon' : 'Active'}</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.cardSalaryContainer}>
                      <Text style={styles.cardSalaryLabel}>{t('jobs_list.est_salary')}</Text>
                      <Text style={styles.cardSalaryValue}>{job.salary || t('jobs_list.negotiable')}</Text>
                    </View>
                    <View style={styles.cardActionBtn}>
                      <Text style={styles.cardActionText}>{t('jobs_list.view_details')}</Text>
                      <Ionicons name="chevron-forward" size={12} color="#bc36ad" />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Job Seekers Premium Promo */}
        <View style={styles.postJobWrapper}>
          <View style={styles.premiumSeekerCard}>
            <View style={styles.premiumSeekerTop}>
              <View style={styles.premiumSeekerIcon}>
                <MaterialCommunityIcons name="star-shooting" size={24} color="#bc36ad" />
              </View>
              <View style={styles.premiumSeekerTextContainer}>
                <Text style={styles.premiumSeekerTitle}>{t('home.premium_job_seekers')}</Text>
                <Text style={styles.premiumSeekerSub}>{t('home.starting_at')}</Text>
              </View>
            </View>

            <View style={styles.premiumSeekerBenefits}>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="flash" size={14} color="#f59e0b" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.urgent_recruitment')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="cash-outline" size={14} color="#10b981" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.high_salary')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="rocket-outline" size={14} color="#bc36ad" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.fast_response')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="document-text-outline" size={14} color="#3b82f6" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.show_more')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="shield-checkmark-outline" size={14} color="#10b981" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.genuine_verification')}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.premiumSeekerBtn}
              onPress={() => navigation.navigate('UpgradeSeeker')}
            >
              <Text style={styles.premiumSeekerBtnText}>{t('home.upgrade_now')}</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>

      <JobsSidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        navigation={navigation}
      />

      {/* Ask Pincode Modal */}
      <Modal visible={askPincodeVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Set Your Pincode</Text>
            </View>

            <View style={styles.modalForm}>
              <Text style={styles.modalSubtitle}>
                Please select or enter your 6-digit pincode to customize your job search and find local opportunities near you.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Search Area / Pincode</Text>
                <TextInput 
                  style={styles.textInput} 
                  value={modalPincodeQuery} 
                  onChangeText={setModalPincodeQuery} 
                  placeholder="Enter pincode, city or area" 
                  keyboardType="default"
                />

                {/* Suggestions List */}
                {modalPincodeSuggestions.length > 0 && (
                  <View style={styles.suggestionsContainer}>
                    {modalPincodeSuggestions.map((item) => (
                      <TouchableOpacity
                        key={item.pincode}
                        style={styles.suggestionItem}
                        onPress={() => {
                          setSelectedModalPincode(item.pincode);
                          setModalPincodeQuery(`${item.pincode} - ${item.area}, ${item.city}`);
                          setModalPincodeSuggestions([]);
                        }}
                      >
                        <Ionicons name="location-outline" size={16} color="#475569" style={{ marginRight: 8 }} />
                        <Text style={styles.suggestionText}>
                          {item.pincode} - {item.area}, {item.city} ({item.state})
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Show custom option if input is 6 digit number */}
                {/^\d{6}$/.test(modalPincodeQuery) && !modalPincodeSuggestions.some(s => s.pincode === modalPincodeQuery) && (
                  <View style={styles.suggestionsContainer}>
                    <TouchableOpacity
                      style={styles.suggestionItem}
                      onPress={() => {
                        setSelectedModalPincode(modalPincodeQuery);
                        setModalPincodeSuggestions([]);
                      }}
                    >
                      <Ionicons name="add-circle-outline" size={16} color="#bc36ad" style={{ marginRight: 8 }} />
                      <Text style={[styles.suggestionText, { color: '#bc36ad', fontWeight: 'bold' }]}>
                        Use custom pincode "{modalPincodeQuery}"
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Selected Pincode Indicator */}
              {selectedModalPincode && (
                <View style={styles.selectedPincodeInfo}>
                  <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                  <Text style={styles.selectedPincodeText}>Selected: {selectedModalPincode}</Text>
                </View>
              )}

              <TouchableOpacity 
                style={[styles.saveBtn, !selectedModalPincode && { backgroundColor: '#cbd5e1' }]} 
                onPress={() => selectedModalPincode && handleSaveUserPincode(selectedModalPincode)}
                disabled={!selectedModalPincode || savingPincode}
              >
                {savingPincode ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.saveBtnText}>Save and Continue</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  contentArea: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuButton: {
    padding: 4,
    marginRight: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    marginLeft: 16,
    flex: 1,
  },
  welcomeText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1e293b',
    marginTop: 2,
    letterSpacing: -0.5,
  },
  highlightText: {
    color: '#bc36ad',
  },
  actionButton: {
    width: 48,
    height: 48,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  actionDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    backgroundColor: '#ef4444',
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#F8FAFC',
  },
  section: { marginTop: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', paddingHorizontal: 24, marginBottom: 8 },
  sectionSubtitle: { fontSize: 12, color: '#64748b', fontWeight: '600', paddingHorizontal: 24, marginBottom: 16 },
  viewAllText: { fontSize: 13, color: '#bc36ad', fontWeight: '700' },
  horizontalScroll: { paddingLeft: 24 },
  
  // Pincode Ad Styles
  pincodeAdCard: { width: 200, backgroundColor: 'white', borderRadius: 16, marginRight: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  pincodeAdImage: { width: '100%', height: 100 },
  pincodeAdContent: { padding: 12 },
  pincodeAdTitle: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  pincodeAdDesc: { fontSize: 11, color: '#64748b', fontWeight: '500', marginBottom: 8, lineHeight: 14 },
  pincodeAdBadge: { alignSelf: 'flex-start', backgroundColor: '#bc36ad', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  pincodeAdBadgeText: { fontSize: 9, fontWeight: 'bold', color: 'white' },

  bannerContainer: { marginHorizontal: 20, marginTop: 10, borderRadius: 24, overflow: 'hidden' },
  bannerCarousel: { height: 160 },
  bannerSlide: { width: width - 40, height: 160, position: 'relative' },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80, justifyContent: 'flex-end', padding: 12 },
  bannerSlideTitle: { color: 'white', fontSize: 14, fontWeight: '900', letterSpacing: -0.5 },
  bannerSlideDesc: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '500', marginTop: 2 },

  // Sponsored badge on pincode ad slides
  sponsoredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(188,54,173,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
    gap: 4,
  },
  sponsoredBadgeText: { color: 'white', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },

  // Dot pagination indicators
  dotRow: {
    position: 'absolute',
    bottom: 8,
    right: 12,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  dot: { height: 6, borderRadius: 3 },
  dotActive: { width: 16, backgroundColor: 'white' },
  dotInactive: { width: 6, backgroundColor: 'rgba(255,255,255,0.5)' },
  heroBanner: {
    padding: 20,
    borderRadius: 24,
    height: 130,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  bannerCircle: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.1)', width: 100, height: 100, borderRadius: 50, top: -20, right: -20 },
  bannerContent: { flex: 1, justifyContent: 'center' },
  bannerBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', marginBottom: 8 },
  bannerBadgeText: { color: '#fff', fontSize: 8, fontWeight: '900' },
  bannerTitle: { fontSize: 20, fontWeight: '900', color: '#fff', lineHeight: 24 },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 4, fontWeight: '500' },
  bannerPrimaryBtn: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, marginTop: 12, alignSelf: 'flex-start' },
  bannerPrimaryBtnText: { color: '#bc36ad', fontSize: 11, fontWeight: '900', marginRight: 4 },
  bannerRightSide: { justifyContent: 'center', alignItems: 'flex-end', width: 50 },
  bannerIconGlass: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', transform: [{ rotate: '15deg' }] },

  // Category Styles
  categoryCard: {
    width: 110,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  categoryTitle: { fontSize: 12, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  categoryFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobCountText: { fontSize: 9, color: '#94A3B8', fontWeight: '700' },
  categoryArrow: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FDF2F8', justifyContent: 'center', alignItems: 'center' },

  // Government Jobs Styles
  govJobCard: {
    width: 280,
    height: 180,
    borderRadius: 20,
    marginRight: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  govJobBanner: {
    width: '100%',
    height: 120,
  },
  govJobActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  govJobActionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    justifyContent: 'center',
  },
  govJobActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  // Post Job Styles - FRIENDLY & EASY (COMPACT)
  postJobWrapper: { paddingHorizontal: 20, marginTop: 25, marginBottom: 10 },
  postJobSimpleCard: {
    backgroundColor: '#fdf4ff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fae8ff',
  },
  postJobSimpleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  postJobSimpleIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
  postJobSimpleText: {
    marginLeft: 14,
    flex: 1,
  },
  postJobSimpleTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  postJobSimpleSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    fontWeight: '500',
    lineHeight: 15,
  },
  postJobSimpleBtn: {
    backgroundColor: '#bc36ad',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  postJobSimpleBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    marginRight: 6,
  },

  // Premium Seeker Card Styles
  premiumSeekerCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#fdf4ff',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  premiumSeekerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  premiumSeekerIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#fdf4ff',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumSeekerTextContainer: {
    marginLeft: 14,
    flex: 1,
  },
  premiumSeekerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  premiumSeekerSub: {
    fontSize: 12,
    color: '#bc36ad',
    marginTop: 2,
    fontWeight: '800',
  },
  premiumSeekerBenefits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  premiumSeekerBenefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  premiumSeekerBenefitText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginLeft: 6,
  },
  premiumSeekerBtn: {
    backgroundColor: '#bc36ad',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
  },
  premiumSeekerBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    marginRight: 8,
  },

  // Job List Styles
  premiumCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  cardMain: { flexDirection: 'row' },
  cardLogoContainer: { position: 'relative', marginRight: 14 },
  cardLogoInner: {
    width: 52,
    height: 52,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
  },
  fullImage: { width: '100%', height: '100%' },
  cardVerifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#bc36ad',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  cardInfo: { flex: 1 },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#1e293b', flex: 1, marginRight: 8 },
  cardTypeChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cardTypeChipText: { fontSize: 9, fontWeight: '800', color: '#bc36ad', textTransform: 'uppercase' },
  cardCompanyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  cardCompany: { fontSize: 13, fontWeight: '600', color: '#64748b', marginRight: 8 },
  cardStatusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  cardStatusText: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  cardMetaItem: { flexDirection: 'row', alignItems: 'center' },
  cardMetaText: { fontSize: 11, color: '#94a3b8', marginLeft: 4, fontWeight: '600' },
  cardMetaDivider: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#cbd5e1', marginHorizontal: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f8fafc',
  },
  cardSalaryContainer: { flexDirection: 'column' },
  cardSalaryLabel: { fontSize: 9, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardSalaryValue: { fontSize: 13, fontWeight: '800', color: '#1e293b', marginTop: 1 },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf4ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  cardActionText: { fontSize: 11, fontWeight: '800', color: '#bc36ad', marginRight: 4 },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 40 },
  emptyStateText: { marginTop: 10, fontSize: 14, color: '#94A3B8', fontWeight: '600' },

  // Ask Pincode Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, minHeight: 380 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  modalForm: { gap: 15 },
  modalSubtitle: { fontSize: 13, color: '#64748b', fontWeight: '500', lineHeight: 18, marginBottom: 10 },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#475569' },
  textInput: { backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 15, height: 50, fontSize: 16 },
  saveBtn: { backgroundColor: '#bc36ad', height: 55, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  selectedPincodeInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#dcfce7', padding: 12, borderRadius: 12, marginTop: 5 },
  selectedPincodeText: { fontSize: 14, fontWeight: 'bold', color: '#166534' },

  // Pincode Suggestions Styles
  suggestionsContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 4,
    maxHeight: 180,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    zIndex: 1000,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  suggestionText: {
    fontSize: 14,
    color: '#334155',
  },
});

export default JobsHomeScreen;
