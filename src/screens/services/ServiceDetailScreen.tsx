import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Linking,
  TextInput,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, addDoc, query, where, onSnapshot, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';

const { width } = Dimensions.get('window');

export default function ServiceDetailScreen({ route, navigation }: any) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { service } = route.params;

  const [currentService, setCurrentService] = useState<any>(service);
  const displayService = currentService || service;

  const [userRating, setUserRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewsList, setReviewsList] = useState<any[]>([]);

  const serviceLocationName = String(displayService.location || '').split(',')[0] || 'Local';
  const serviceSubCategory = String(displayService.subCategory || '').toLowerCase();

  const totalReviews = reviewsList.length;
  const averageRating = totalReviews > 0
    ? (reviewsList.reduce((acc, curr) => acc + (curr.rating || 0), 0) / totalReviews).toFixed(1)
    : (displayService.rating ? Number(displayService.rating).toFixed(1) : '5.0');

  const tabs = [
    t('service_detail.overview'),
    displayService.type === 'product' ? t('service_detail.featured_products') : t('service_detail.featured_services'),
    t('service_detail.reviews'),
    t('service_detail.gallery')
  ];

  const [activeTab, setActiveTab] = useState(t('service_detail.overview'));

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'vendors', service.id), (snapshot) => {
      if (snapshot.exists()) {
        setCurrentService({ id: snapshot.id, ...snapshot.data() });
      }
    });
    return () => unsub();
  }, [service.id]);

  useEffect(() => {
    // Query reviews for this vendor/service ID globally
    const reviewsRef = collection(db, 'reviews');
    const q = query(
      reviewsRef,
      where('vendorId', '==', service.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
      setReviewsList(items);
    }, (error) => {
      console.log("Error loading reviews dynamically: ", error);
    });

    return () => unsubscribe();
  }, [service.id]);

  const handleCall = () => Linking.openURL(`tel:${service.phone}`);
  const handleWhatsApp = () => Linking.openURL(`whatsapp://send?phone=${service.phone}`);

  const handleDirections = () => {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(service.location)}`;
    Linking.openURL(mapsUrl);
  };

  const handleSubmitReview = async () => {
    if (!reviewText.trim()) {
      Alert.alert("Review Content Required", "Please type a review before submitting.");
      return;
    }
    try {
      const authorName = auth.currentUser?.displayName || auth.currentUser?.email?.split('@')[0] || 'Guest User';
      
      // 1. Add review doc
      await addDoc(collection(db, 'reviews'), {
        vendorId: service.id,
        author: authorName,
        authorId: auth.currentUser?.uid || 'guest',
        rating: userRating,
        text: reviewText,
        createdAt: Date.now()
      });

      // 2. Fetch all reviews to calculate genuine rating and count
      const reviewsQ = query(
        collection(db, 'reviews'),
        where('vendorId', '==', service.id)
      );
      const querySnapshot = await getDocs(reviewsQ);
      const allReviews = querySnapshot.docs.map(doc => doc.data());
      const count = allReviews.length;
      const average = count > 0
        ? allReviews.reduce((sum, r) => sum + (r.rating || 0), 0) / count
        : 5;

      // 3. Update the vendor document in Firestore
      await updateDoc(doc(db, 'vendors', service.id), {
        rating: average,
        reviewsCount: count
      });

      setReviewText('');
      setUserRating(5);
      Alert.alert('Review Submitted', 'Thank you! Your review has been posted globally.');
    } catch (e: any) {
      console.error("Error submitting review to firestore: ", e);
      Alert.alert("Submission Error", e.message);
    }
  };

  const PRIMARY_COLOR = '#bc36ad';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[1]} contentContainerStyle={{ paddingBottom: 20 + insets.bottom }}>

        {/* 1. Translucent Back Button and Luxury Hero Cover */}
        <View style={styles.imageGallery}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {displayService.images && displayService.images.length > 0 ? (
              displayService.images.map((imgUri: string, idx: number) => (
                <Image key={idx} source={{ uri: imgUri }} style={styles.heroImage} />
              ))
            ) : (
              <>
                <Image source={{ uri: displayService.image || `https://picsum.photos/seed/${displayService.id}1/800/600` }} style={styles.heroImage} />
                <Image source={{ uri: `https://picsum.photos/seed/${displayService.id}2/800/600` }} style={styles.heroImage} />
                <Image source={{ uri: `https://picsum.photos/seed/${displayService.id}3/800/600` }} style={styles.heroImage} />
              </>
            )}
          </ScrollView>
          <LinearGradient
            colors={['rgba(0,0,0,0.5)', 'transparent', 'rgba(15, 23, 42, 0.95)']}
            style={styles.imageOverlay}
          />

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>

          <View style={styles.titleOverlay}>
            <View style={styles.badgeRow}>
              {service.tookVerification && (
                <View style={styles.genuinePill}>
                  <Ionicons name="shield-checkmark" size={10} color="white" />
                  <Text style={styles.genuinePillText}>Genuine Verified</Text>
                </View>
              )}
              {service.plan === 'big' && (
                <View style={styles.premiumPill}>
                  <Ionicons name="heart" size={10} color="#fbbf24" />
                  <Text style={styles.premiumText}>{t('service_detail.trusted')}</Text>
                </View>
              )}
              {service.plan === 'small' && (
                <View style={styles.recommendedPill}>
                  <Ionicons name="thumbs-up" size={10} color="white" />
                  <Text style={styles.verifiedPillText}>{t('service_detail.recommended')}</Text>
                </View>
              )}
              <View style={styles.openPill}><Text style={styles.openPillText}>{t('service_detail.open')}</Text></View>
            </View>

            <Text style={styles.titleText}>{service.businessName}</Text>

            {/* Real-time Rating and Live Indicator */}
            <View style={styles.realTimeRatingContainer}>
              <Ionicons name="star" size={16} color="#fbbf24" />
              <Text style={styles.ratingNumber}>{averageRating}</Text>
              <Text style={styles.ratingReviewsText}>
                ({totalReviews} {totalReviews === 1 ? 'review' : 'reviews'})
              </Text>
              <View style={styles.dotSeparator} />
              <Text style={styles.liveNowText}>Live Now 🟢</Text>
            </View>

            <View style={styles.locationTag}>
              <Ionicons name="location" size={14} color="rgba(255,255,255,0.7)" />
              <Text style={styles.categoryText}>
                {(() => {
                  const safeServiceSubCategory = String(service.subCategory || '').toLowerCase();
                  const subKey = safeServiceSubCategory
                    .replace(/ & /g, '_')
                    .replace(/ \/ /g, '_')
                    .replace(/ /g, '_')
                    .replace(/-/g, '_')
                    .replace(/[^a-z0-9_]/g, '');
                  const translated = t(`subcategories.${subKey}`);
                  const displaySub = translated === `subcategories.${subKey}` ? String(service.subCategory || '') : translated;
                  return displaySub;
                })()} • {String(service.location || '').split(',')[0] || 'Local'}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Premium Capsule Tab Bar */}
        <View style={styles.tabBarWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarScroll}>
            {tabs.map(tab => {
              const isActive = activeTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setActiveTab(tab)}
                  style={[styles.tabCapsule, isActive && styles.tabCapsuleActive]}
                >
                  <Text style={[styles.tabCapsuleText, isActive && styles.tabCapsuleTextActive]}>
                    {tab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 3. Elite Content Sections */}
        <View style={styles.contentArea}>
          {activeTab === t('service_detail.overview') && (
            <>
              {/* Quick Details Desk - Compact & Modern Card */}
              <View style={styles.compactDeskCard}>
                
                {/* 1. Address Section */}
                <View style={styles.deskRow}>
                  <View style={[styles.deskIconWrapper, { backgroundColor: '#eff6ff' }]}>
                    <Ionicons name="location" size={16} color="#2563eb" />
                  </View>
                  <View style={styles.deskContent}>
                    <Text style={styles.deskLabel}>ADDRESS & LOCATION</Text>
                    <Text style={styles.deskValue} numberOfLines={2}>{displayService.location}</Text>
                  </View>
                  <TouchableOpacity style={styles.deskActionBtnBlue} onPress={handleDirections}>
                    <Ionicons name="navigate" size={12} color="#2563eb" style={{ marginRight: 2 }} />
                    <Text style={styles.deskActionTextBlue}>Map</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.deskDivider} />

                {/* 2. Contact Section */}
                <View style={styles.deskRow}>
                  <View style={[styles.deskIconWrapper, { backgroundColor: '#ecfdf5' }]}>
                    <Ionicons name="call" size={16} color="#10b981" />
                  </View>
                  <View style={styles.deskContent}>
                    <Text style={styles.deskLabel}>CONTACT MOBILE</Text>
                    <Text style={styles.deskValue}>{displayService.phone || '+91 98765 43210'}</Text>
                  </View>
                  <TouchableOpacity style={styles.deskActionBtnGreen} onPress={handleCall}>
                    <Ionicons name="call" size={12} color="#10b981" style={{ marginRight: 2 }} />
                    <Text style={styles.deskActionTextGreen}>Call</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.deskDivider} />

                {/* 3. Timings Section */}
                <View style={styles.deskRow}>
                  <View style={[styles.deskIconWrapper, { backgroundColor: '#fffbeb' }]}>
                    <Ionicons name="time" size={16} color="#d97706" />
                  </View>
                  <View style={styles.deskContent}>
                    <Text style={styles.deskLabel}>ALL DAYS TIMINGS</Text>
                    <Text style={styles.deskValue}>{displayService.timings || '10:00 AM - 11:00 PM'}</Text>
                  </View>
                  <View style={styles.deskBadgeOpen}>
                    <View style={styles.deskBadgeDot} />
                    <Text style={styles.deskBadgeText}>Open</Text>
                  </View>
                </View>
              </View>

              {/* 4. About Us Card */}
              <View style={styles.cardSection}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <View style={[styles.iconBox, { backgroundColor: '#fae8ff' }]}>
                    <Ionicons name="business" size={20} color="#8eabeb" />
                  </View>
                  <Text style={styles.structuredSectionTitle}>About Us</Text>
                </View>
                <Text style={styles.descriptionText}>
                  {service.description || (() => {
                    const subKey = serviceSubCategory
                      .replace(/ & /g, '_')
                      .replace(/ \/ /g, '_')
                      .replace(/ /g, '_')
                      .replace(/-/g, '_')
                      .replace(/[^a-z0-9_]/g, '');
                    const translated = t(`subcategories.${subKey}`);
                    const dispSub = translated === `subcategories.${subKey}` ? displayService.subCategory || 'service' : translated;

                    if (i18n.language === 'te') {
                      return `${serviceLocationName} లో ప్రముఖ ${dispSub} గా, మేము అసాధారణమైన నాణ్యత మరియు కస్టమర్-ఫస్ట్ సర్వీస్ పై గర్వపడుతున్నాము.`;
                    } else if (i18n.language === 'hi') {
                      return `${serviceLocationName} में एक प्रमुख ${dispSub} के रूप में, हम असाधरण गुणवत्ता और ग्राहक-प्रथम सेवा पर गर्व करते हैं।`;
                    } else if (i18n.language === 'kn') {
                      return `${serviceLocationName} ನಲ್ಲಿ ಪ್ರಮುಖ ${dispSub} ಆಗಿ, ನಾವು ಅಸಾಧಿಕ ಗುಣಮಟ್ಟ ಮತ್ತು ಗ್ರಾಹಕ-ಮೊದಲ ಸೇವೆಗೆ ಹೆಮ್ಮೆಪಡುತ್ತೇವೆ.`;
                    }
                    return "As a leading " + (displayService.subCategory || 'service') + " in " + serviceLocationName + ", we pride ourselves on exceptional quality and customer-first service.";
                  })()}
                </Text>
              </View>
            </>
          )}

        {activeTab === (displayService.type === 'product' ? t('service_detail.featured_products') : t('service_detail.featured_services')) && (
          <View style={styles.cardSection}>
            <Text style={styles.cardTitle}>{displayService.type === 'product' ? t('service_detail.featured_products') : t('service_detail.featured_services')}</Text>
            {(!displayService.catalog || displayService.catalog.length === 0) ? (
              <Text style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', marginVertical: 20 }}>
                {displayService.type === 'product' ? 'No featured products listed yet.' : 'No featured services listed yet.'}
              </Text>
            ) : (
              displayService.catalog.map((item: any, i: number) => (
                <View key={i} style={styles.serviceCard}>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{item.name}</Text>
                    <Text style={styles.serviceDesc}>{item.description || t('service_detail.includes_support')}</Text>
                  </View>
                  <Text style={[styles.servicePrice, (item.price === null || item.price === undefined || item.price === '') && { fontSize: 11, color: '#94a3b8' }]}>
                    {item.price !== null && item.price !== undefined && item.price !== '' ? `₹${item.price}` : 'Price on Request'}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {(activeTab === t('service_detail.reviews')) && (
          <View style={{ gap: 20 }}>
            {/* Write a Review Section */}
            <View style={[styles.cardSection, styles.premiumReviewContainer]}>
              <View style={styles.reviewFormHeader}>
                <Ionicons name="create-outline" size={18} color="#8eabeb" style={{ marginRight: 6 }} />
                <Text style={styles.premiumReviewTitle}>Write a Review</Text>
              </View>

              {/* Dynamic Interactive Rating Selector Dashboard */}
              <View style={styles.ratingDashboard}>
                <View style={styles.starsContainer}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity 
                      key={star} 
                      onPress={() => setUserRating(star)} 
                      activeOpacity={0.6}
                      style={styles.starTouch}
                    >
                      <Ionicons
                        name={star <= userRating ? "star" : "star-outline"}
                        size={32}
                        color={star <= userRating ? "#fbbf24" : "#cbd5e1"}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.ratingLabelWrapper}>
                  <Text style={styles.ratingLabelText}>
                    {(() => {
                      switch (userRating) {
                        case 1: return 'Poor 😞';
                        case 2: return 'Fair 😐';
                        case 3: return 'Good 🙂';
                        case 4: return 'Very Good 😃';
                        case 5: return 'Excellent! 😍';
                        default: return 'Tap to rate';
                      }
                    })()}
                  </Text>
                </View>
              </View>

              {/* Review Text Input with character count */}
              <View style={styles.reviewInputWrapper}>
                <TextInput
                  style={styles.premiumReviewInput}
                  placeholder="Share your genuine experience with this business..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  maxLength={300}
                  value={reviewText}
                  onChangeText={setReviewText}
                />
                <Text style={styles.charCountText}>{reviewText.length} / 300</Text>
              </View>

              <TouchableOpacity
                style={styles.premiumSubmitBtn}
                onPress={handleSubmitReview}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={reviewText.trim().length > 0 ? ['#8eabeb', '#8eabeb'] : ['#e2e8f0', '#cbd5e1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.premiumSubmitGradient}
                >
                  <Ionicons name="paper-plane-outline" size={16} color={reviewText.trim().length > 0 ? "white" : "#94a3b8"} style={{ marginRight: 6 }} />
                  <Text style={[styles.premiumSubmitBtnText, { color: reviewText.trim().length > 0 ? "white" : "#94a3b8" }]}>
                    Submit Feedback
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Reviews List */}
            <View style={styles.cardSection}>
              <Text style={styles.cardTitle}>Customer Reviews</Text>
              {reviewsList.length === 0 ? (
                <Text style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', marginVertical: 10 }}>
                  No reviews yet. Be the first to review!
                </Text>
              ) : (
                reviewsList.map((item) => (
                  <View key={item.id} style={styles.reviewItem}>
                    <View style={styles.reviewHeader}>
                      <Text style={styles.reviewAuthor}>{item.author}</Text>
                      <Text style={styles.reviewDate}>
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Just now'}
                      </Text>
                    </View>
                    <View style={styles.reviewStarsRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                          key={star}
                          name={star <= item.rating ? "star" : "star-outline"}
                          size={14}
                          color="#fbbf24"
                        />
                      ))}
                    </View>
                    <Text style={styles.reviewTextContent}>{item.text}</Text>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {(activeTab === t('service_detail.gallery')) && (
          <View style={{ gap: 20 }}>
            {/* Photos Showcase */}
            <View style={styles.cardSection}>
              <Text style={styles.cardTitle}>Photos & Work Showcase</Text>
              <View style={styles.galleryGrid}>
                {displayService.images && displayService.images.length > 0 ? (
                  displayService.images.map((imgUri: string, idx: number) => (
                    <Image key={idx} source={{ uri: imgUri }} style={styles.galleryImage} />
                  ))
                ) : (
                  <>
                    <Image source={{ uri: displayService.image || `https://picsum.photos/seed/${displayService.id}1/400/300` }} style={styles.galleryImage} />
                    <Image source={{ uri: `https://picsum.photos/seed/${displayService.id}2/400/300` }} style={styles.galleryImage} />
                    <Image source={{ uri: `https://picsum.photos/seed/${displayService.id}3/400/300` }} style={styles.galleryImage} />
                    <Image source={{ uri: `https://picsum.photos/seed/${displayService.id}4/400/300` }} style={styles.galleryImage} />
                  </>
                )}
              </View>
            </View>

            {/* Videos Showcase */}
            <View style={styles.cardSection}>
              <Text style={styles.cardTitle}>Promotional Videos</Text>
              {displayService.videos && displayService.videos.length > 0 ? (
                <View style={styles.galleryGrid}>
                  {displayService.videos.map((vidUri: string, idx: number) => (
                    <TouchableOpacity 
                      key={idx} 
                      style={[styles.galleryImage, { backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }]}
                      onPress={() => Linking.openURL(vidUri)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="play-circle" size={48} color="#10b981" />
                      <View style={{ position: 'absolute', bottom: 8, left: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', padding: 4, borderRadius: 4, alignItems: 'center' }}>
                        <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>Play Video {idx + 1}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <Text style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', marginVertical: 10 }}>
                  No promotional videos uploaded yet.
                </Text>
              )}
            </View>
          </View>
        )}

<View style={{ height: 140 }} />
        </View >
      </ScrollView >

  {/* 5. Translucent Blur Floating bottom Action Bar */ }
  < View style = { styles.footerWrap } >
    <View style={styles.actionBar}>
      <TouchableOpacity style={styles.circleActionButton} onPress={handleWhatsApp}>
        <Ionicons name="logo-whatsapp" size={22} color="#10b981" />
        <Text style={styles.circleActionText}>WhatsApp</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.mainCallButton} onPress={handleCall}>
        <LinearGradient
          colors={['#2563eb', '#1d4ed8']}
          style={styles.mainCallGradient}
        >
          <Ionicons name="call" size={18} color="white" />
          <Text style={styles.mainCallText}>{t('service_detail.call_business')}</Text>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity style={styles.circleActionButton} onPress={handleDirections}>
        <Ionicons name="navigate-circle" size={22} color="#3b82f6" />
        <Text style={styles.circleActionText}>Directions</Text>
      </TouchableOpacity>
    </View>
      </View >
    </View >
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },

  // Hero Image gallery
  imageGallery: { height: 380, position: 'relative' },
  heroImage: { width: width, height: 380 },
  imageOverlay: { position: 'absolute', top: 0, bottom: 0, width: '100%' },

  // Custom Floating Back button
  backBtn: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    backdropFilter: 'blur(10px)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },

  // Hero Overlay
  titleOverlay: { position: 'absolute', bottom: 30, left: 20, right: 20 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  premiumPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(245, 158, 11, 0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: '#fbbf24' },
  premiumText: { color: '#fbbf24', fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  recommendedPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#10b981', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, gap: 4 },
  verifiedPillText: { color: 'white', fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  openPill: { backgroundColor: '#22c55e', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  openPillText: { color: 'white', fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },

  titleText: { fontSize: 28, fontWeight: 'bold', color: 'white', lineHeight: 34, letterSpacing: -0.5 },

  // Real-time Rating Row
  realTimeRatingContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 5 },
  ratingNumber: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  ratingReviewsText: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 13 },
  dotSeparator: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  liveNowText: { color: '#4ade80', fontWeight: 'bold', fontSize: 13 },

  locationTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  categoryText: { fontSize: 14, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },

  // Premium Capsule Tab Bar
  tabBarWrapper: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 12
  },
  tabBarScroll: { paddingHorizontal: 15, gap: 8 },
  tabCapsule: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginRight: 6
  },
  tabCapsuleActive: {
    backgroundColor: '#bc36ad'
  },
  tabCapsuleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569'
  },
  tabCapsuleTextActive: {
    color: 'white'
  },

  contentArea: { padding: 15 },

  // Premium contact Card
  premiumContactCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 15,
    elevation: 3,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10
  },
  premiumContactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  contactDetails: { flex: 1 },
  contactLabel: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 0.5 },
  contactVal: { fontSize: 14, color: '#1e293b', fontWeight: '700', marginTop: 2 },

  // Regular Cards
  cardSection: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    elevation: 3,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 15 },
  descriptionText: { fontSize: 14, color: '#475569', lineHeight: 24, fontWeight: '500' },

  serviceCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  serviceInfo: { flex: 1 },
  serviceName: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  serviceDesc: { fontSize: 12, color: '#94a3b8', marginTop: 3 },
  servicePrice: { fontSize: 16, fontWeight: '800', color: '#bc36ad' },

  // Review Form styles
  starsRow: { flexDirection: 'row', gap: 8, marginBottom: 15 },
  reviewInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    height: 90,
    textAlignVertical: 'top',
    marginBottom: 15,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc'
  },
  submitReviewBtn: {
    borderRadius: 12,
    overflow: 'hidden'
  },
  submitGradient: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  submitReviewBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },

  // Reviews List
  reviewItem: { marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 15 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  reviewAuthor: { fontWeight: 'bold', color: '#1e293b', fontSize: 14 },
  reviewDate: { fontSize: 11, color: '#94a3b8' },
  reviewStarsRow: { flexDirection: 'row', gap: 2, marginBottom: 6 },
  reviewTextContent: { color: '#475569', fontSize: 13, lineHeight: 18 },

  // Gallery
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  galleryImage: { width: (width - 60) / 2, height: 120, borderRadius: 12 },

  // Translucent blurring floating bottom action bar
  footerWrap: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingHorizontal: 15,
    paddingBottom: 35,
    paddingTop: 12
  },
  actionBar: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  circleActionButton: { flex: 1.2, alignItems: 'center', gap: 4 },
  circleActionText: { fontSize: 11, fontWeight: '700', color: '#475569' },

  mainCallButton: { flex: 2, height: 48, borderRadius: 12, overflow: 'hidden', elevation: 4 },
  mainCallGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  mainCallText: { color: 'white', fontWeight: '800', fontSize: 14 },

  // Structured Details Styles
  structuredSectionTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  structuredText: { fontSize: 13, color: '#475569', lineHeight: 20, marginTop: 4 },
  structuredSubText: { fontSize: 12, color: '#94a3b8', marginTop: 4, marginBottom: 8 },
  directionsInlineBtn: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    marginTop: 10
  },
  directionsInlineBtnText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  callInlineBtn: {
    backgroundColor: '#16a34a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    marginTop: 8
  },
  callInlineBtnText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  timingsFlexRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' },
  timingsDayText: { fontSize: 13, color: '#475569', fontWeight: 'bold' },
  timingsTimeText: { fontSize: 13, color: '#1e293b', fontWeight: '800' },
  genuinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#10b981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  genuinePillText: {
    color: 'white',
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase'
  },
  
  // Compact Details Desk Card Styles
  compactDeskCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  deskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  deskIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deskContent: {
    flex: 1,
    marginRight: 10,
  },
  deskLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  deskValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 18,
  },
  deskActionBtnBlue: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  deskActionTextBlue: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  deskActionBtnGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  deskActionTextGreen: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#10b981',
  },
  deskDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 4,
  },
  deskBadgeOpen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  deskBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  deskBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#065f46',
  },
  
  // Premium Interactive Review Styles
  premiumReviewContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 24,
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
  },
  reviewFormHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  premiumReviewTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  ratingDashboard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#faf5ff',
    padding: 12,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f3e8ff',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  starTouch: {
    padding: 2,
  },
  ratingLabelWrapper: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#f3e8ff',
  },
  ratingLabelText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#bc36ad',
  },
  reviewInputWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  premiumReviewInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    paddingBottom: 24,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#0f172a',
  },
  charCountText: {
    position: 'absolute',
    bottom: 8,
    right: 12,
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '600',
  },
  premiumSubmitBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  premiumSubmitGradient: {
    flexDirection: 'row',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumSubmitBtnText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
});
