import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, TextInput, Dimensions, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { auth, db } from '../../services/firebase';
import { doc, getDoc, collection, query, where, onSnapshot, limit } from 'firebase/firestore';
import { ALL_CATEGORIES } from '../../data/categories';
import { ALL_PRODUCTS } from '../../data/products';
import ServicesSidebar from '../../components/ServicesSidebar';
const { width } = Dimensions.get('window');
const PRIMARY_COLOR = '#2563EB';
const SECONDARY_COLOR = '#1E40AF';
// Pre-defined color pairs for the grid items to maintain the premium look
const COLOR_PALETTES = [
  { color: '#eff6ff', iconColor: '#2563EB' },
  { color: '#f0f9ff', iconColor: '#0ea5e9' },
  { color: '#f0fdf4', iconColor: '#10b981' },
  { color: '#fff1f2', iconColor: '#f43f5e' },
  { color: '#eff6ff', iconColor: '#3b82f6' },
  { color: '#f5f3ff', iconColor: '#8b5cf6' },
  { color: '#fff7ed', iconColor: '#f97316' },
  { color: '#fffbeb', iconColor: '#eab308' },
  { color: '#eff6ff', iconColor: '#6366f1' },
  { color: '#f0fdf4', iconColor: '#059669' },
];

const SERVICE_CATS = [
  {
    id: 'my-business',
    name: 'My Business',
    icon8: 'https://img.icons8.com/color/96/briefcase.png',
  },
  {
    id: 'doctors',
    name: 'Doctors',
    icon8: 'https://img.icons8.com/color/96/doctor-male.png',
  },
  {
    id: 'repair-services',
    name: 'Repair & Services',
    icon8: 'https://img.icons8.com/color/96/maintenance.png',
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    icon8: 'https://img.icons8.com/color/96/real-estate.png',
  },
  {
    id: 'pg-hostel',
    name: 'PG / Hostel',
    icon8: 'https://img.icons8.com/color/96/bed.png',
  },
  {
    id: 'rent-hire',
    name: 'Rent or Hire',
    icon8: 'https://img.icons8.com/color/96/handshake.png',
  },
  {
    id: 'daily-needs',
    name: 'Daily Needs',
    icon8: 'https://img.icons8.com/color/96/shopping-basket-2.png',
  },
  {
    id: 'beauty-wellness',
    name: 'Beauty',
    icon8: 'https://img.icons8.com/color/96/spa-flower.png',
  },
  {
    id: 'education',
    name: 'Education',
    icon8: 'https://img.icons8.com/color/96/student-male.png',
  },
  {
    id: 'food-dining',
    name: 'Food',
    icon8: 'https://img.icons8.com/color/96/restaurant.png',
  },
  {
    id: 'transport',
    name: 'Transport',
    icon8: 'https://img.icons8.com/color/96/taxi.png',
  },
  {
    id: 'b2b',
    name: 'B2B',
    icon8: 'https://img.icons8.com/color/96/factory.png',
  },
  {
    id: 'cake_shops',
    name: 'Cake Shop',
    icon8: 'https://img.icons8.com/color/96/birthday-cake.png',
  },
  {
    id: 'caterers',
    name: 'Caterers',
    icon8: 'https://img.icons8.com/color/96/waiter.png',
  },
  {
    id: 'contractors',
    name: 'Contractors',
    icon8: 'https://img.icons8.com/color/96/construction-worker.png',
  },
  {
    id: 'more',
    name: 'More',
    icon8: 'https://img.icons8.com/color/96/more.png',
  },
];

const PRODUCT_CATS = [...ALL_PRODUCTS.slice(0, 6), ALL_PRODUCTS[40], ALL_PRODUCTS[41], ALL_PRODUCTS[42], ALL_PRODUCTS[43], ALL_PRODUCTS[44]].map((prod, index) => {
  const iconMap: Record<string, any> = {
    'prod1': { name: 'apartment', type: 'MaterialIcons' },
    'prod2': { name: 'tv', type: 'Ionicons' },
    'prod3': { name: 'settings', type: 'Ionicons' },
    'prod4': { name: 'construction', type: 'MaterialIcons' },
    'prod5': { name: 'checkroom', type: 'MaterialIcons' },
    'prod6': { name: 'cart', type: 'Ionicons' },
    'prod7': { name: 'medical-services', type: 'MaterialIcons' },
    'prod8': { name: 'inventory', type: 'MaterialIcons' },
    'prod9': { name: 'biotech', type: 'MaterialIcons' },
    'prod10': { name: 'settings', type: 'Ionicons' },
    'prod11': { name: 'science', type: 'MaterialIcons' },
    'prod12': { name: 'weekend', type: 'MaterialIcons' },
    'prod13': { name: 'agriculture', type: 'MaterialIcons' },
    'prod14': { name: 'directions-car', type: 'MaterialIcons' },
    'prod15': { name: 'home', type: 'MaterialIcons' },
    'prod16': { name: 'business', type: 'MaterialIcons' },
    'prod17': { name: 'handyman', type: 'MaterialIcons' },
    'prod18': { name: 'card-giftcard', type: 'MaterialIcons' },
    'prod19': { name: 'restaurant', type: 'MaterialIcons' },
    'prod20': { name: 'checkroom', type: 'MaterialIcons' },
    'prod21': { name: 'menu-book', type: 'MaterialIcons' },
    'prod22': { name: 'face', type: 'MaterialIcons' },
    'prod23': { name: 'window', type: 'MaterialIcons' },
    'prod24': { name: 'engineering', type: 'MaterialIcons' },
    'prod25': { name: 'diamond', type: 'MaterialIcons' },
    'prod26': { name: 'computer', type: 'MaterialIcons' },
    'prod27': { name: 'watch', type: 'MaterialIcons' },
    'prod28': { name: 'local-florist', type: 'MaterialIcons' },
    'prod29': { name: 'verified-user', type: 'MaterialIcons' },
    'prod30': { name: 'pedal-bike', type: 'MaterialIcons' },
    'prod31': { name: 'smartphone', type: 'MaterialIcons' },
    'prod32': { name: 'note', type: 'MaterialIcons' },
    'prod33': { name: 'work', type: 'MaterialIcons' },
    'prod34': { name: 'terrain', type: 'MaterialIcons' },
    'prod35': { name: 'two-wheeler', type: 'MaterialIcons' },
    'prod36': { name: 'train', type: 'MaterialIcons' },
    'prod37': { name: 'shopping-bag', type: 'MaterialIcons' },
    'prod38': { name: 'memory', type: 'MaterialIcons' },
    'prod39': { name: 'bolt', type: 'MaterialIcons' },
    'prod40': { name: 'medication', type: 'MaterialIcons' },
    'prod41': { name: 'eco', type: 'MaterialIcons' },
    'prod42': { name: 'cleaning-services', type: 'MaterialIcons' },
    'prod43': { name: 'business-center', type: 'MaterialIcons' },
    'prod44': { name: 'kitchen', type: 'MaterialIcons' },
    'prod45': { name: 'sports-soccer', type: 'MaterialIcons' },
  };

  const imageMap: Record<string, string> = {
    'prod1': 'https://img.icons8.com/fluency_systems/96/heavy-machinery.png',
    'prod2': 'https://img.icons8.com/color/96/smart-tv.png',
    'prod3': 'https://img.icons8.com/color/96/engine-parts.png',
    'prod4': 'https://img.icons8.com/color/96/construction.png',
    'prod5': 'https://img.icons8.com/color/96/t-shirt.png',
    'prod6': 'https://img.icons8.com/color/96/groceries.png',
    'prod7': 'https://img.icons8.com/color/96/medical-doctor.png',
    'prod8': 'https://img.icons8.com/color/96/cardboard-box.png',
    'prod9': 'https://img.icons8.com/color/96/chemistry-flask.png',
    'prod10': 'https://img.icons8.com/color/96/mechanical-engine.png',
    'prod11': 'https://img.icons8.com/color/96/science.png',
    'prod12': 'https://img.icons8.com/color/96/armchair.png',
    'prod13': 'https://img.icons8.com/color/96/tractor.png',
    'prod14': 'https://img.icons8.com/color/96/car.png',
    'prod15': 'https://img.icons8.com/color/96/home-decor.png',
    'prod16': 'https://img.icons8.com/color/96/steel-beams.png',
    'prod17': 'https://img.icons8.com/color/96/power-tools.png',
    'prod18': 'https://img.icons8.com/color/96/gift.png',
    'prod19': 'https://img.icons8.com/color/96/cooking-pot.png',
    'prod20': 'https://img.icons8.com/color/96/textile.png',
    'prod21': 'https://img.icons8.com/color/96/notebook.png',
    'prod22': 'https://img.icons8.com/color/8/lipstick.png',
    'prod23': 'https://img.icons8.com/color/96/curtains.png',
    'prod24': 'https://img.icons8.com/color/96/engineer.png',
    'prod25': 'https://img.icons8.com/color/96/diamond-ring.png',
    'prod26': 'https://img.icons8.com/color/96/computer.png',
    'prod27': 'https://img.icons8.com/color/96/watch.png',
    'prod28': 'https://img.icons8.com/color/96/herbal-tea.png',
    'prod29': 'https://img.icons8.com/color/96/security-badge.png',
    'prod30': 'https://img.icons8.com/color/96/bicycle.png',
    'prod31': 'https://img.icons8.com/color/96/smartphone.png',
    'prod32': 'https://img.icons8.com/color/96/notepad.png',
    'prod33': 'https://img-icons8.com/fluency_systems/96/suitcase.png',
    'prod34': 'https://img.icons8.com/color/96/granite.png',
    'prod35': 'https://img.icons8.com/color/96/bicycle.png',
    'prod36': 'https://img.icons8.com/color/96/train.png',
    'prod37': 'https://img.icons8.com/color/96/leather-bag.png',
    'prod38': 'https://img.icons8.com/color/96/integrated-circuit.png',
    'prod39': 'https://img.icons8.com/color/96/lightning.png',
    'prod40': 'https://img.icons8.com/color/96/medicine.png',
    'prod41': 'https://img.icons8.com/color/96/solar-energy.png',
    'prod42': 'https://img.icons8.com/color/96/cleaning-services.png',
    'prod43': 'https://img.icons8.com/color/96/office-building.png',
    'prod44': 'https://img.icons8.com/color/96/refrigerator.png',
    'prod45': 'https://img.icons8.com/color/96/dumbbell.png',
  };
  return {
    id: prod.id,
    name: prod.name,
    icon: iconMap[prod.id] || { name: 'inventory-2', type: 'MaterialIcons' },
    image: imageMap[prod.id] || 'https://img.icons8.com/color/96/package.png',
    count: `${(index + 1) * 154} Items`
  };
});

export default function ServicesHomeScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userVendorStatus, setUserVendorStatus] = useState<string | null>(null);
  const [banners, setBanners] = useState<any[]>([]);
  const [promoBanners, setPromoBanners] = useState<any[]>([]);
  const [topVendors, setTopVendors] = useState<any[]>([]);
  const [registeredVendors, setRegisteredVendors] = useState<any[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(true);
  const [userBusinesses, setUserBusinesses] = useState<any[]>([]);
  const [showBusinessDropdown, setShowBusinessDropdown] = useState(false);
  React.useEffect(() => {
    const fetchStatus = async () => {
      const userId = auth.currentUser?.uid;
      if (userId) {
        const docSnap = await getDoc(doc(db, 'users', userId));
        if (docSnap.exists()) {
          setUserVendorStatus(docSnap.data().vendorStatus || null);
        }
      }
    };
    fetchStatus();

    // Fetch Banners for Services
    const bannerQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'Service'),
      where('isActive', '==', true)
    );
    const unsubscribeBanners = onSnapshot(bannerQuery, (snapshot) => {
      const bannerList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setBanners(bannerList);
    });
    // Fetch Mid-Banners (ServicePromo)
    const promoQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'ServicePromo'),
      where('isActive', '==', true)
    );

    const unsubscribePromo = onSnapshot(promoQuery, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPromoBanners(list);
    });

    // Fetch Top Vendors (Growth Plan) - show all publicly visible vendors
    const vendorQuery = query(
      collection(db, 'vendors'),
      where('publiclyVisible', '==', true),
      limit(10)
    );

    const unsubscribeVendors = onSnapshot(vendorQuery, (snapshot) => {
      const vendorsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Filter in memory for growth plan
      const growthVendors = vendorsData.filter((v: any) => v.plan === 'growth' || v.isBoosted === true);
      setTopVendors(growthVendors.length > 0 ? growthVendors : vendorsData.slice(0, 5));
      setRegisteredVendors(vendorsData);
      setLoadingVendors(false);
    });

    // Fetch user's businesses
    const userId = auth.currentUser?.uid;
    if (userId) {
      const businessesQuery = query(
        collection(db, 'vendors'),
        where('userId', '==', userId)
      );

      const unsubscribeBusinesses = onSnapshot(businessesQuery, (snapshot: any) => {
        const businesses = snapshot.docs.map((doc: any) => ({
          id: doc.id,
          ...doc.data()
        }));
        setUserBusinesses(businesses);
      });

      return () => {
        unsubscribeBanners();
        unsubscribePromo();
        unsubscribeVendors();
        unsubscribeBusinesses;
      };
    }

    return () => {
      unsubscribeBanners();
      unsubscribePromo();
      unsubscribeVendors();
    };
  }, []);

  // Auto-scroll logic for banners
  const bannerScrollRef = React.useRef<ScrollView>(null);
  const promoScrollRef = React.useRef<ScrollView>(null);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [activePromoIndex, setActivePromoIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activeBannerIndex + 1) % banners.length;
      bannerScrollRef.current?.scrollTo({ x: nextIndex * (width - 40), animated: true });
      setActiveBannerIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeBannerIndex, banners]);

  useEffect(() => {
    if (promoBanners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activePromoIndex + 1) % promoBanners.length;
      promoScrollRef.current?.scrollTo({ x: nextIndex * (width - 40), animated: true });
      setActivePromoIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activePromoIndex, promoBanners]);

  function handleBusinessSelect(business: any) {
    setShowBusinessDropdown(false);
    // Navigate to vendor dashboard with the specific business ID
    navigation.navigate('VendorDashboard', { businessId: business.id });
  }

  function handleMyBusinessPress() {
    if (userBusinesses.length > 1) {
      // Show dropdown if user has multiple businesses
      setShowBusinessDropdown(true);
    } else if (userBusinesses.length === 1) {
      // Navigate directly if only one business
      navigation.navigate('VendorDashboard', { businessId: userBusinesses[0].id });
    } else {
      // Navigate to registration if no businesses
      navigation.navigate('VendorRegistration');
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ServicesSidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        navigation={navigation}
      />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        {/* Premium Header Section */}
        <LinearGradient
          colors={['#8eabeb', '#8eabeb', '#8eabeb']}
          style={styles.headerGradient}
        >
          <SafeAreaView edges={['top']}>
            <View style={styles.headerTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => setSidebarVisible(true)} style={{ marginRight: 15 }}>
                  <Ionicons name="menu" size={30} color="#1e293b" />
                </TouchableOpacity>
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.brandTitle}>MEESENT</Text>
                    <View style={{ marginLeft: 8, backgroundColor: '#2563EB', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                      <Text style={{ fontSize: 10, color: 'white', fontWeight: 'bold', textTransform: 'uppercase' }}>{i18n.language}</Text>
                    </View>
                  </View>
                  <Text style={styles.brandSub}>{t('services_home.brand_sub')}</Text>
                </View>
              </View>
              <View style={styles.headerActions}>
                <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="notifications-outline" size={22} color="#1e293b" />
                  <View style={styles.notifBadge} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.profileBtn}>
                  <Ionicons name="person" size={20} color={PRIMARY_COLOR} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.headerContent}>
              <Text style={styles.headerHeadline}>{t('services_home.headline')} {t('services_home.headline_bold')}</Text>
            </View>

            {/* Premium Search Bar */}
            <View style={styles.searchContainer}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={20} color="#94a3b8" />
                <TextInput
                  style={styles.searchInput}
                  placeholder={t('services_home.search_placeholder')}
                  placeholderTextColor="#94a3b8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                <TouchableOpacity style={styles.filterBtn}>
                  <Ionicons name="options" size={20} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={styles.body}>
          {/* Top Dynamic Carousel (General Services) */}
          {banners.length > 0 && (
            <View style={[styles.bannerContainer, { marginTop: 0, marginBottom: 20 }]}>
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
                {banners.map((banner: any, index) => (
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

          {/* Section: Category Grid */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.main_categories')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ServicesList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all_directory')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.catGrid}>
              {SERVICE_CATS.filter(cat => {
                if (!searchQuery) return true;
                const query = searchQuery.toLowerCase();
                return cat.name.toLowerCase().includes(query);
              }).map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catCard}
                  onPress={() => {
                    if (cat.id === 'my-business') {
                      handleMyBusinessPress();
                    } else if (cat.id === 'b2b') {
                      navigation.navigate('ProductsList', { category: 'All' });
                    } else {
                      navigation.navigate('ServicesList', { category: cat.name });
                    }
                  }}
                >
                  <View style={styles.catIconContainer}>
                    <Image
                      source={{ uri: cat.icon8 }}
                      style={{ width: 32, height: 32 }}
                      resizeMode="contain"
                    />
                  </View>
                  <Text numberOfLines={1} style={styles.catLabel}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Dynamic Promo Banner Area (Bulk Sourcing) */}
          <View style={styles.bannerContainer}>
            {promoBanners.length > 0 ? (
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
            ) : (
              <TouchableOpacity style={styles.promoBanner}>
                <LinearGradient
                  colors={['#1e293b', '#0f172a']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.promoGradient}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.promoTitle}>{t('services_home.bulk_sourcing_title')}</Text>
                    <Text style={styles.promoDesc}>{t('services_home.bulk_sourcing_desc')}</Text>
                    <View style={styles.promoBtn}>
                      <Text style={styles.promoBtnText}>{t('services_home.start_sourcing')}</Text>
                    </View>
                  </View>
                  <Ionicons name="rocket" size={80} color="rgba(255,255,255,0.1)" style={styles.promoIcon} />
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>

          {/* Section: Product Mart Categories (NEW) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.product_mart')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProductsList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all_mart')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.catGrid}>
              {PRODUCT_CATS.filter(prod => {
                if (!searchQuery) return true;
                const query = searchQuery.toLowerCase();
                return prod.name.toLowerCase().includes(query);
              }).map((prod) => (
                <TouchableOpacity
                  key={prod.id}
                  style={styles.catCard}
                  onPress={() => navigation.navigate('ProductsList', { category: prod.name })}
                >
                  <View style={styles.catIconContainer}>
                    {prod.icon.type === 'MaterialIcons' ? (
                      <MaterialIcons name={prod.icon.name} size={32} color="#2563EB" />
                    ) : (
                      <Ionicons name={prod.icon.name} size={32} color="#2563EB" />
                    )}
                  </View>
                  <Text numberOfLines={1} style={styles.catLabel}>{prod.name}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.catCard}
                onPress={() => navigation.navigate('ProductsList', { category: 'All' })}
              >
                <View style={styles.catIconContainer}>
                  <Ionicons name="grid-outline" size={24} color="#64748b" />
                </View>
                <Text numberOfLines={1} style={styles.catLabel}>{t('services_home.all_mart')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Section: Featured Products (Moved Below) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.featured_products')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProductsList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all')}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
              {PRODUCT_CATS.map((prod) => (
                <TouchableOpacity
                  key={prod.id}
                  style={styles.productCard}
                  onPress={() => navigation.navigate('ProductsList', { category: prod.name })}
                >
                  <View style={styles.productImgContainer}>
                    <Image
                      source={{ uri: prod.image }}
                      style={styles.productImg}
                      resizeMode="contain"
                    />
                    <View style={styles.hotBadge}>
                      <Text style={styles.hotBadgeText}>{t('services_home.hot')}</Text>
                    </View>
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>{t(`product_categories.${prod.id}`)}</Text>
                    <View style={styles.productFooter}>
                      <Text style={styles.productCount}>{prod.count.replace('Items', t('services_home.items'))}</Text>
                      <View style={styles.productArrow}>
                        <Ionicons name="arrow-forward" size={14} color="white" />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
              <View style={{ width: 20 }} />
            </ScrollView>
          </View>

          {/* Section: Top Rated Vendors (Moved Below Featured Products) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.top_rated_vendors')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ServicesList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all')}</Text>
              </TouchableOpacity>
            </View>

            {loadingVendors ? (
              <ActivityIndicator color={PRIMARY_COLOR} />
            ) : topVendors.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('services_home.finding_partners')}</Text>
              </View>
            ) : (
              <View style={{ paddingHorizontal: 20 }}>
                {topVendors.slice(0, 5).map((vendor) => (
                  <TouchableOpacity
                    key={vendor.id}
                    style={styles.realtimeVendorCard}
                    onPress={() => navigation.navigate('ServiceDetail', { service: vendor })}
                  >
                    <View style={styles.realtimeVendorImgWrapper}>
                      <Image
                        source={{ uri: vendor.businessImage || `https://picsum.photos/seed/${vendor.id}/400/300` }}
                        style={styles.realtimeVendorImg}
                      />
                      {vendor.isOnline !== false && (
                        <View style={styles.onlinePulseOuter}>
                          <View style={styles.onlinePulseInner} />
                        </View>
                      )}
                    </View>
                    <View style={styles.realtimeVendorInfo}>
                      <View style={styles.realtimeHeader}>
                        <Text style={styles.realtimeVendorName} numberOfLines={1}>{vendor.businessName}</Text>
                        <View style={styles.liveBadge}>
                          <View style={styles.liveDot} />
                          <Text style={styles.liveText}>LIVE</Text>
                        </View>
                      </View>
                      <Text style={styles.realtimeVendorLoc} numberOfLines={1}>
                        <Ionicons name="location" size={12} color="#64748b" /> {vendor.location || 'Local Area'}
                      </Text>
                      <View style={styles.realtimeFooter}>
                        <View style={styles.ratingBoxMini}>
                          <Ionicons name="star" size={10} color="white" />
                          <Text style={styles.ratingVal}>4.8</Text>
                        </View>
                        <Text style={styles.vendorPriceMini}>₹ {vendor.priceForTwo || '499'} • {vendor.category || 'Service'}</Text>
                      </View>
                    </View>
                    <TouchableOpacity style={styles.callBtnMini}>
                      <Ionicons name="call" size={18} color="white" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Section: Registered Shops (NEW) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.registered_shops')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ServicesList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all_mart')}</Text>
              </TouchableOpacity>
            </View>

            {loadingVendors ? (
              <ActivityIndicator color={PRIMARY_COLOR} />
            ) : registeredVendors.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('services_home.growing_shops')}</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
                {registeredVendors.map((vendor) => (
                  <TouchableOpacity
                    key={vendor.id}
                    style={styles.vendorCard}
                    onPress={() => navigation.navigate('ServiceDetail', { service: vendor })}
                  >
                    <View style={styles.vendorImgContainer}>
                      <Image
                        source={{ uri: vendor.businessImage || `https://picsum.photos/seed/${vendor.id}/400/300` }}
                        style={styles.vendorImg}
                      />
                      {vendor.isVerified && (
                        <View style={styles.verifiedBadge}>
                          <Ionicons name="shield-checkmark" size={10} color="white" />
                        </View>
                      )}
                    </View>
                    <View style={styles.vendorInfo}>
                      <Text style={styles.vendorName} numberOfLines={1}>{vendor.businessName}</Text>
                      <Text style={styles.vendorLocMini} numberOfLines={1}>{vendor.location?.split(',')[0] || 'Local Shop'}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
                <View style={{ width: 20 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Business Selection Modal */}
      <Modal
        visible={showBusinessDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBusinessDropdown(false)}
      >
        <TouchableOpacity
          style={styles.dropdownOverlay}
          activeOpacity={1}
          onPress={() => setShowBusinessDropdown(false)}
        >
          <View style={styles.dropdownContainer}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>Select Business</Text>
              <TouchableOpacity onPress={() => setShowBusinessDropdown(false)}>
                <Ionicons name="close" size={24} color="#1e293b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dropdownScroll}>
              {userBusinesses.map((business: any) => (
                <TouchableOpacity
                  key={business.id}
                  style={styles.dropdownItem}
                  onPress={() => handleBusinessSelect(business)}
                >
                  <View style={styles.dropdownItemLeft}>
                    <View style={styles.dropdownItemIcon}>
                      <Ionicons name="business" size={20} color="#bc36ad" />
                    </View>
                    <View style={styles.dropdownItemText}>
                      <Text style={styles.dropdownItemName}>{business.businessName}</Text>
                      <Text style={styles.dropdownItemType}>{business.category}</Text>
                    </View>
                  </View>
                  <View style={styles.dropdownItemRight}>
                    <View style={[
                      styles.statusBadge,
                      business.status === 'active' ? styles.statusActive : styles.statusPending
                    ]}>
                      <View style={[
                        styles.statusDot,
                        business.status === 'active' ? styles.statusDotActive : styles.statusDotPending
                      ]} />
                      <Text style={[
                        styles.statusText,
                        business.status === 'active' ? styles.statusTextActive : styles.statusTextPending
                      ]}>
                        {business.status === 'active' ? 'ACTIVE' : business.status?.toUpperCase() || 'PENDING'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#cbd5e1" />
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.addBusinessBtn}
              onPress={() => {
                setShowBusinessDropdown(false);
                navigation.navigate('VendorRegistration');
              }}
            >
              <Ionicons name="add-circle" size={20} color="#bc36ad" />
              <Text style={styles.addBusinessText}>Add New Business</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdfdfd' },
  headerGradient: {
    paddingBottom: 30,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -1.5,
  },
  brandSub: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: 'bold',
    marginTop: -4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  notifBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    backgroundColor: '#ff4d4d',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: PRIMARY_COLOR,
  },
  profileBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'white',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 10,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  greetingText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  userName: {
    fontSize: 16,
    color: 'white',
    fontWeight: '900',
    marginLeft: 5,
  },
  headerHeadline: {
    fontSize: 28,
    color: 'white',
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 34,
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginTop: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: 'white',
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
  },
  filterBtn: {
    width: 40,
    height: 40,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    paddingTop: 10,
  },
  section: {
    marginTop: 10,
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  viewAll: {
    fontSize: 13,
    color: PRIMARY_COLOR,
    fontWeight: 'bold',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  catCard: {
    width: (width - 64) / 4,
    alignItems: 'center',
    marginBottom: 20,
  },
  catIconContainer: {
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1e293b',
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  bannerContainer: { marginHorizontal: 20, marginBottom: 30, borderRadius: 30, overflow: 'hidden' },
  bannerCarousel: { height: 130 },
  bannerSlide: { width: width - 40, height: 130, position: 'relative' },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 50, justifyContent: 'flex-end', padding: 15 },
  bannerSlideTitle: { color: 'white', fontSize: 14, fontWeight: '900' },
  promoBanner: {
    borderRadius: 30,
    overflow: 'hidden',
    marginBottom: 30,
  },
  promoGradient: {
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '900',
  },
  promoDesc: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 15,
  },
  promoBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  promoBtnText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  promoIcon: {
    position: 'absolute',
    right: -10,
    bottom: -10,
  },
  productCard: {
    width: 200,
    backgroundColor: 'white',
    marginRight: 15,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  productImgContainer: {
    width: '100%',
    height: 120,
    position: 'relative',
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productImg: {
    width: '100%',
    height: '100%',
  },
  hotBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  hotBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  productInfo: {
    padding: 15,
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 10,
    height: 40,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productCount: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  productArrow: {
    width: 24,
    height: 24,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vendorCard: {
    width: 160,
    backgroundColor: 'white',
    marginRight: 15,
    borderRadius: 20,
    padding: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  vendorImgContainer: {
    width: '100%',
    height: 100,
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 10,
    position: 'relative',
  },
  vendorImg: {
    width: '100%',
    height: '100%',
  },
  verifiedBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: '#3b82f6',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  recommendBadgeMini: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: '#2563EB',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  vendorInfo: {
    marginTop: 5,
  },
  vendorName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  ratingRowMini: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingTextMini: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#475569',
    marginLeft: 3,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#cbd5e1',
    marginHorizontal: 5,
  },
  vendorLocMini: {
    fontSize: 11,
    color: '#94a3b8',
    flex: 1,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  realtimeVendorCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 12,
    marginBottom: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 5,
    elevation: 1,
  },
  realtimeVendorImgWrapper: {
    position: 'relative',
    padding: 3,
  },
  realtimeVendorImg: {
    width: 80,
    height: 80,
    borderRadius: 15,
    backgroundColor: '#f1f5f9',
    borderWidth: 2,
    borderColor: '#22c55e', // Glowing ring
  },
  onlinePulseOuter: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    padding: 4,
    borderRadius: 10,
  },
  onlinePulseInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
    borderWidth: 2,
    borderColor: 'white',
  },
  realtimeVendorInfo: {
    flex: 1,
    marginLeft: 15,
  },
  realtimeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  realtimeVendorName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    flex: 1,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff1f2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ef4444',
  },
  realtimeVendorLoc: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 8,
  },
  realtimeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ratingBoxMini: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16a34a',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    gap: 4,
  },
  ratingVal: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  vendorPriceMini: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  callBtnMini: {
    width: 40,
    height: 40,
    backgroundColor: '#2563EB',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },

  // Business Dropdown Styles
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    overflow: 'hidden',
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1e293b',
  },
  dropdownScroll: {
    maxHeight: 400,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  dropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dropdownItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#bc36ad15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  dropdownItemText: {
    flex: 1,
  },
  dropdownItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  dropdownItemType: {
    fontSize: 13,
    color: '#64748b',
  },
  dropdownItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusActive: {
    backgroundColor: '#dcfce7',
  },
  statusPending: {
    backgroundColor: '#fef3c7',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotActive: {
    backgroundColor: '#10b981',
  },
  statusDotPending: {
    backgroundColor: '#f59e0b',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  statusTextActive: {
    color: '#166534',
  },
  statusTextPending: {
    color: '#92400e',
  },
  addBusinessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 8,
  },
  addBusinessText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#bc36ad',
  },
});