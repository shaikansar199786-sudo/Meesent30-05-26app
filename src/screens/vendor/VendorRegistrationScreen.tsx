import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { auth, db } from '../../services/firebase';
import { doc, setDoc, updateDoc, getDoc, serverTimestamp, collection } from 'firebase/firestore';
import Toast from 'react-native-toast-message';
import { FlatList } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  requestForegroundPermissionsAsync,
  getCurrentPositionAsync,
  reverseGeocodeAsync,
  Accuracy
} from 'expo-location';
import { ALL_CATEGORIES } from '../../data/categories';
import { ALL_PRODUCTS } from '../../data/products';
const SERVICE_CATEGORIES = ALL_CATEGORIES.map(cat => cat.name);
const PRODUCT_CATEGORIES = ALL_PRODUCTS.map(prod => prod.name);
const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];
export default function VendorRegistrationScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const isEditing = route.params?.isEditing || false;
  const planData = route.params?.planData || null;
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditing);
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [type, setType] = useState('service');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [activeDay, setActiveDay] = useState('');
  const [activeField, setActiveField] = useState<'open' | 'close'>('open');
  const [searchQuery, setSearchQuery] = useState('');
  const [subSearchQuery, setSubSearchQuery] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(isEditing);
  const [experience, setExperience] = useState('');
  const [website, setWebsite] = useState('');
  const [priceForTwo, setPriceForTwo] = useState('');
  const [isPureVeg, setIsPureVeg] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [expandedStep, setExpandedStep] = useState<number>(route.params?.initialStep || 1);
  const [selectedPlan, setSelectedPlan] = useState<'small' | 'big' | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | '6months' | '1year'>('monthly');
  const [gstNumber, setGstNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [tookVerification, setTookVerification] = useState(false);

  const [images, setImages] = useState<string[]>([]);
  const [weeklyTimings, setWeeklyTimings] = useState<any>(
    DAYS_OF_WEEK.reduce((acc, day) => ({ ...acc, [day]: { open: '09:00 AM', close: '09:00 PM', isClosed: false } }), {})
  );

  React.useEffect(() => {
    if (isEditing) {
      fetchBusinessData();
    }
  }, [isEditing]);

  // Auto-capture location when step 4 is opened
  React.useEffect(() => {
    if (expandedStep === 4 && !latitude && !longitude) {
      getCurrentLocation();
    }
  }, [expandedStep]);

  const fetchBusinessData = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      // First, get the user document to find the businessId
      const userDocSnap = await getDoc(doc(db, 'users', userId));
      let businessId = null;
      
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        businessId = userData.businessId;
      }
      
      // If no businessId, try the old method (userId as document ID)
      const docId = businessId || userId;
      const docSnap = await getDoc(doc(db, 'vendors', docId));
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBusinessName(data.businessName || '');
        setCategory(data.category || '');
        setSubCategory(data.subCategory || '');
        setType(data.type || 'service');
        setLocation(data.location || '');
        setPhone(data.phone || '');
        setDescription(data.description || '');
        setExperience(data.experience || '');
        setWebsite(data.website || '');
        setPriceForTwo(data.priceForTwo || '');
        setIsPureVeg(data.isPureVeg || false);
        setLatitude(data.latitude || null);
        setLongitude(data.longitude || null);
        setImages(data.images || []);
        if (data.weeklyTimings) {
          setWeeklyTimings(data.weeklyTimings);
        }
      }
    } catch (error) {
      console.error("Error fetching business data:", error);
    } finally {
      setInitialLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({
        type: 'error',
        text1: 'Permission Required',
        text2: 'Please allow access to your photos to upload media!'
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      const newImages = result.assets.map(asset => asset.uri);
      setImages([...images, ...newImages]);
    }
  };

  const removeImage = (index: number) => {
    const updated = [...images];
    updated.splice(index, 1);
    setImages(updated);
  };

  const getCurrentLocation = async () => {
    try {
      setLoading(true);
      let { status } = await requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Permission Denied', text2: 'Enable location in settings' });
        return;
      }
      let loc = await getCurrentPositionAsync({
        accuracy: Accuracy.High,
      });

      const { latitude, longitude } = loc.coords;
      setLatitude(latitude);
      setLongitude(longitude);

      let addressArr = await reverseGeocodeAsync({ latitude, longitude });
      if (addressArr.length > 0) {
        const a = addressArr[0];
        const parts = [
          a.name,
          a.streetNumber,
          a.street,
          a.district,
          a.city,
          a.subregion,
          a.region,
          a.postalCode
        ].filter(p => p && String(p).trim() !== '');
        
        const formatted = parts.join(', ');
        setLocation(formatted || `${latitude}, ${longitude}`);
      }

      Toast.show({ type: 'success', text1: 'Location Fixed', text2: 'Exact device location captured' });
      
      // Show location display after capturing location
      setShowMap(true);
    } catch (error: any) {
      Toast.show({ type: 'error', text1: 'Location Error', text2: error.message });
    } finally {
      setLoading(false);
    }
  };

  const applyToAllDays = () => {
    const mondayTiming = weeklyTimings['Monday'];
    const newTimings = { ...weeklyTimings };
    DAYS_OF_WEEK.forEach(day => {
      newTimings[day] = { ...mondayTiming };
    });
    setWeeklyTimings(newTimings);
    Toast.show({ type: 'success', text1: 'Updated', text2: 'Monday timings applied to all days' });
  };

  const openTimePicker = (day: string, field: 'open' | 'close') => {
    setActiveDay(day);
    setActiveField(field);
    setShowTimeModal(true);
  };

  const handleTimeSelect = (time: string) => {
    updateTiming(activeDay, activeField, time);
    setShowTimeModal(false);
  };

  const updateTiming = (day: string, field: string, value: any) => {
    setWeeklyTimings({
      ...weeklyTimings,
      [day]: { ...weeklyTimings[day], [field]: value }
    });
  };

  const categoriesToDisplay = (type === 'service' ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES)
    .filter(cat => cat.toLowerCase().includes(searchQuery.toLowerCase()));

  // Flattened list of all subcategories with their parent categories
  const allSubCategoriesWithParent = React.useMemo(() => {
    const source = type === 'service' ? ALL_CATEGORIES : ALL_PRODUCTS;
    const flattened: { subCategory: string; parentCategory: string }[] = [];
    source.forEach(cat => {
      cat.subCategories.forEach(sub => {
        flattened.push({ subCategory: sub, parentCategory: cat.name });
      });
    });
    return flattened;
  }, [type]);

  const subCategoriesToDisplay = (() => {
    if (!category) {
      // Show all subcategories with parent category info when no category is selected
      return allSubCategoriesWithParent
        .filter(item => item.subCategory.toLowerCase().includes(subSearchQuery.toLowerCase()));
    }
    const source = type === 'service' ? ALL_CATEGORIES : ALL_PRODUCTS;
    const found = source.find(c => c.name === category);
    return (found?.subCategories || []).filter(sub =>
      sub.toLowerCase().includes(subSearchQuery.toLowerCase())
    ).map(sub => ({ subCategory: sub, parentCategory: category }));
  })();

  // Auto-select main category when subcategory is selected
  const handleSubCategorySelect = (item: { subCategory: string; parentCategory: string }) => {
    setSubCategory(item.subCategory);
    setCategory(item.parentCategory);
    setShowSubModal(false);
    setSubSearchQuery('');
    if (expandedStep === 3) setExpandedStep(4);
  };

  const handleSave = async () => {
    if (!businessName || !category || !subCategory || !location || !phone || !description) {
      Toast.show({ type: 'error', text1: 'Required Fields', text2: 'Please fill in all business details' });
      return;
    }

    setLoading(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) throw new Error('User not logged in');

      const vendorData: any = {
        businessName,
        category,
        subCategory,
        type,
        location,
        phone,
        description,
        experience,
        website,
        priceForTwo,
        isPureVeg,
        images,
        weeklyTimings,
        latitude,
        longitude,
        selectedPlan,
        gstNumber,
        panNumber,
        tookVerification,
        updatedAt: serverTimestamp(),
      };

      if (planData) {
        vendorData.planId = planData.planId;
        vendorData.planDurationId = planData.planDurationId;
        vendorData.paymentOption = planData.paymentOption;
        vendorData.totalPayable = planData.totalPayable;
        vendorData.subscriptionStatus = 'pending_payment';
      }

      if (isEditing) {
        // Get business ID from user document for existing businesses
        const userDocSnap = await getDoc(doc(db, 'users', userId));
        let businessId = userId; // Default to old method
        
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          if (userData.businessId) {
            businessId = userData.businessId;
          }
        }
        
        await updateDoc(doc(db, 'vendors', businessId), vendorData);
        Toast.show({ type: 'success', text1: 'Success', text2: 'Business details updated!' });
        navigation.goBack();
      } else {
        vendorData.ownerId = userId;
        vendorData.userId = userId; // Add userId field for querying user businesses
        vendorData.status = 'pending'; // Set to pending for admin approval
        vendorData.createdAt = serverTimestamp();
        vendorData.publiclyVisible = false; // Require admin approval before making visible

        // Generate a unique document ID for the business
        const businessRef = doc(collection(db, 'vendors'));
        await setDoc(businessRef, vendorData);
        
        // Store the business ID in the user document for reference
        await updateDoc(doc(db, 'users', userId), {
          isVendor: true,
          vendorStatus: 'pending_payment',
          businessId: businessRef.id,
        });

        Toast.show({ type: 'success', text1: 'Registration Complete', text2: 'Your business profile is live!' });
        navigation.navigate('VendorDashboard');
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: 'Operation Failed', text2: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={{ marginTop: 15, color: '#2563EB', fontWeight: 'bold' }}>Fetching profile...</Text>
      </View>
    );
  }

  const calculateProgress = () => {
    return Math.round((expandedStep / 6) * 100);
  };

  const progress = calculateProgress();

  return (
    <>
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <StatusBar style="dark" />

      <View style={styles.imageThemeHeader}>
        <SafeAreaView edges={['top']}>
          <View style={styles.imageThemeNav}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backCircle}>
              <Ionicons name="chevron-back" size={22} color="#1e293b" />
            </TouchableOpacity>
            <View style={styles.headerTextCol}>
              <Text style={styles.headerTitleMain}>Business Registration</Text>
              <Text style={styles.headerProgressText}>{progress}% <Text style={{ color: '#94a3b8' }}>Complete</Text></Text>
            </View>
            <TouchableOpacity style={styles.helpCircle}>
              <Ionicons name="help-circle-outline" size={22} color="#64748b" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
        <View style={styles.headerProgressTrack}>
          <View style={[styles.headerProgressBar, { width: `${progress}%` }]} />
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>

          <View style={styles.imageThemeContent}>

            <View style={styles.mainIntro}>
              <Text style={styles.mainIntroTitle}>Add Your Business</Text>
              <Text style={styles.mainIntroSubtitle}>Complete these 6 steps to launch your business</Text>
            </View>

            {/* Section 1: Upload Logo */}
            {expandedStep === 1 ? (
              <View style={styles.imageCardExpanded}>
                <View style={styles.cardSidebar}>
                  <LinearGradient colors={['#bc36ad', '#6d28d9']} style={styles.sidebarIconBox}>
                    <Ionicons name="color-palette" size={18} color="white" />
                  </LinearGradient>
                  <Text style={styles.sidebarStepLabel}>STEP 01</Text>
                  <Text style={styles.sidebarTitle}>Upload Your  Buiness Logo </Text>
                  <Text style={styles.sidebarDesc}>Upload your logo and create your brand identity</Text>
                </View>

                <View style={styles.cardRightContent}>
                  <View style={styles.rightHeader}>
                    <TouchableOpacity style={styles.rightAddBtn} onPress={pickImage}>
                      <Ionicons name="add" size={18} color="#bc36ad" />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity style={styles.logoUploadBox} onPress={pickImage}>
                    <View style={styles.uploadIconCircle}>
                      <Ionicons name="cloud-upload-outline" size={20} color="#bc36ad" />
                    </View>
                    <Text style={styles.uploadBoxTitle}>Upload Logo</Text>
                    <Text style={styles.uploadBoxSubtitle}>PNG, JPG or SVG (Max 5MB)</Text>
                  </TouchableOpacity>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                    {images.map((uri, index) => (
                      <View key={index} style={styles.miniImagePreview}>
                        <TouchableOpacity onPress={() => Linking.openURL(uri)} activeOpacity={0.8}>
                          <Image source={{ uri }} style={styles.miniImage} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.miniDelete} onPress={() => removeImage(index)}>
                          <Ionicons name="close" size={10} color="white" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.imageCardCollapsed} onPress={() => setExpandedStep(1)}>
                <View style={[styles.sidebarIconBox, styles.collapsedIconBox]}>
                  <Ionicons name="color-palette" size={16} color={images.length > 0 ? '#10b981' : '#bc36ad'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sidebarStepLabel, images.length > 0 && { color: '#10b981' }]}>
                    {images.length > 0 ? 'COMPLETED' : 'STEP 01'}
                  </Text>
                  <Text style={styles.sidebarTitle}>Upload Logo</Text>
                </View>
                <Ionicons name={images.length > 0 ? "checkmark-circle" : "chevron-down"} size={18} color={images.length > 0 ? '#10b981' : '#cbd5e1'} />
              </TouchableOpacity>
            )}

            {/* Section 2: Business Basics */}
            {expandedStep === 2 ? (
              <View style={[styles.imageCardExpanded, { flexDirection: 'column' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <LinearGradient colors={['#f5f3ff', '#ede9fe']} style={[styles.sidebarIconBox, { marginBottom: 0, marginRight: 15 }]}>
                    <Ionicons name="business" size={18} color="#bc36ad" />
                  </LinearGradient>
                  <View>
                    <Text style={styles.sidebarStepLabel}>STEP 02</Text>
                    <Text style={styles.sidebarTitle}>Business Basics</Text>
                  </View>
                </View>

                <View style={styles.imageThemeInputGroup}>
                  <Text style={styles.imageThemeLabel}>Business Name</Text>
                  <View style={styles.imageThemeInputWrapper}>
                    <Ionicons name="business-outline" size={14} color="#94a3b8" style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.imageThemeInput}
                      placeholder="Enter Business Name:"
                      value={businessName}
                      onChangeText={setBusinessName}
                    />
                  </View>
                </View>

                <View style={{ gap: 8, marginTop: 5 }}>
                  <TouchableOpacity
                    style={[styles.imageThemeTypeBtn, { flex: 0, height: 48, flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 15 }, type === 'service' && styles.imageThemeTypeBtnActive]}
                    onPress={() => setType('service')}
                  >
                    <Ionicons name="construct-outline" size={16} color={type === 'service' ? '#bc36ad' : '#64748b'} />
                    <Text style={[styles.imageThemeTypeBtnText, { marginTop: 0, marginLeft: 12, fontSize: 12 }, type === 'service' && styles.imageThemeTypeBtnTextActive]}>Service Provider and Retail Traders</Text>
                    {type === 'service' && <Ionicons name="checkmark-circle" size={18} color="#bc36ad" style={{ marginLeft: 'auto' }} />}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.imageThemeTypeBtn, { flex: 0, height: 48, flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 15 }, type === 'product' && styles.imageThemeTypeBtnActive]}
                    onPress={() => setType('product')}
                  >
                    <Ionicons name="cart-outline" size={16} color={type === 'product' ? '#bc36ad' : '#64748b'} />
                    <Text style={[styles.imageThemeTypeBtnText, { marginTop: 0, marginLeft: 12, fontSize: 12 }, type === 'product' && styles.imageThemeTypeBtnTextActive]}>Manufacturer and Bulk Seller</Text>
                    {type === 'product' && <Ionicons name="checkmark-circle" size={18} color="#bc36ad" style={{ marginLeft: 'auto' }} />}
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.imageCardCollapsed} onPress={() => setExpandedStep(2)}>
                <View style={[styles.sidebarIconBox, styles.collapsedIconBox, { backgroundColor: '#f5f3ff' }]}>
                  <Ionicons name="business" size={16} color={businessName ? '#10b981' : '#bc36ad'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sidebarStepLabel, businessName && { color: '#10b981' }]}>
                    {businessName ? 'COMPLETED' : 'STEP 02'}
                  </Text>
                  <Text style={styles.sidebarTitle}>Business Basics</Text>
                </View>
                <Ionicons name={businessName ? "checkmark-circle" : "chevron-down"} size={18} color={businessName ? '#10b981' : '#cbd5e1'} />
              </TouchableOpacity>
            )}

            {/* Section 3: Industry Type */}
            {expandedStep === 3 ? (
              <View style={[styles.imageCardExpanded, { flexDirection: 'column' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <LinearGradient colors={['#fdf4ff', '#fae8ff']} style={[styles.sidebarIconBox, { marginBottom: 0, marginRight: 15 }]}>
                    <Ionicons name="layers" size={18} color="#bc36ad" />
                  </LinearGradient>
                  <View>
                    <Text style={styles.sidebarStepLabel}>STEP 03</Text>
                    <Text style={styles.sidebarTitle}>Industry Type</Text>
                  </View>
                </View>

                <View style={styles.imageThemeInputGroup}>
                  <Text style={styles.imageThemeLabel}>Sub Category</Text>
                  <TouchableOpacity
                    style={styles.imageThemeDropdown}
                    onPress={() => setShowSubModal(true)}
                  >
                    <Text style={[styles.imageThemeDropdownText, !subCategory && { color: '#94a3b8' }]}>{subCategory || 'Select niche...'}</Text>
                    <Ionicons name="chevron-down" size={14} color="#94a3b8" />
                  </TouchableOpacity>
                </View>

                <View style={[styles.imageThemeInputGroup, { marginBottom: 0 }]}>
                  <Text style={styles.imageThemeLabel}>Main Category</Text>
                  <TouchableOpacity
                    style={[styles.imageThemeDropdown, { opacity: 0.7 }]}
                    disabled={true}
                  >
                    <Text style={[styles.imageThemeDropdownText, !category && { color: '#94a3b8' }]}>{category || 'Auto-selected...'}</Text>
                    <Ionicons name="checkmark-circle" size={14} color={category ? '#10b981' : '#cbd5e1'} />
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.imageCardCollapsed} onPress={() => setExpandedStep(3)}>
                <View style={[styles.sidebarIconBox, styles.collapsedIconBox, { backgroundColor: '#fdf4ff' }]}>
                  <Ionicons name="layers" size={16} color={subCategory ? '#10b981' : '#bc36ad'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sidebarStepLabel, subCategory && { color: '#10b981' }]}>
                    {subCategory ? 'COMPLETED' : 'STEP 03'}
                  </Text>
                  <Text style={styles.sidebarTitle}>Industry Type</Text>
                </View>
                <Ionicons name={subCategory ? "checkmark-circle" : "chevron-down"} size={18} color={subCategory ? '#10b981' : '#cbd5e1'} />
              </TouchableOpacity>
            )}

            {/* Section 4: Business Location */}
            {expandedStep === 4 ? (
              <View style={[styles.imageCardExpanded, { flexDirection: 'column' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <LinearGradient colors={['#fdf4ff', '#fae8ff']} style={[styles.sidebarIconBox, { marginBottom: 0, marginRight: 15 }]}>
                    <Ionicons name="location" size={18} color="#bc36ad" />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sidebarStepLabel}>STEP 04</Text>
                    <Text style={styles.sidebarTitle}>Business Location</Text>
                  </View>
                  <TouchableOpacity style={styles.rightAddBtn} onPress={getCurrentLocation}>
                    <Ionicons name="locate" size={16} color="#bc36ad" />
                  </TouchableOpacity>
                </View>

                <View style={styles.imageThemeInputGroup}>
                  <Text style={styles.imageThemeLabel}>Business Address</Text>
                  <View style={styles.imageThemeInputWrapper}>
                    <TextInput
                      style={[styles.imageThemeInput, { height: 70, textAlignVertical: 'top' }]}
                      placeholder="Search or pin location..."
                      multiline
                      value={location}
                      onChangeText={setLocation}
                    />
                  </View>
                </View>

                {showMap && latitude && longitude && (
                  <View style={styles.locationDisplay}>
                    <View style={styles.locationInfo}>
                      <Ionicons name="location" size={24} color="#bc36ad" />
                      <View style={styles.locationText}>
                        <Text style={styles.coordinatesText}>
                          Lat: {latitude.toFixed(6)}, Lng: {longitude.toFixed(6)}
                        </Text>
                        <Text style={styles.addressText} numberOfLines={2}>
                          {location || 'Location captured'}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity 
                      style={styles.closeMapBtn}
                      onPress={() => setShowMap(false)}
                    >
                      <Ionicons name="close" size={20} color="#fff" />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.imageThemeInputGroup}>
                  <Text style={styles.imageThemeLabel}>Contact Phone</Text>
                  <View style={styles.imageThemeInputWrapper}>
                    <Ionicons name="call-outline" size={14} color="#94a3b8" style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.imageThemeInput}
                      placeholder="+91 95738 38144"
                      keyboardType="phone-pad"
                      value={phone}
                      onChangeText={setPhone}
                    />
                  </View>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.imageCardCollapsed} onPress={() => setExpandedStep(4)}>
                <View style={[styles.sidebarIconBox, { marginRight: 15, width: 40, height: 40, borderRadius: 12 }]}>
                  <Ionicons name="location" size={18} color="#bc36ad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sidebarStepLabel}>STEP 04</Text>
                  <Text style={styles.sidebarTitle}>Business Location</Text>
                  <Text style={styles.sidebarDesc}>Add your business location and service areas</Text>
                </View>
                <View style={styles.collapsedChevron}>
                  <Ionicons name="chevron-down" size={18} color="#bc36ad" />
                </View>
              </TouchableOpacity>
            )}

            {/* Section 5: Legal & Documents */}
            {expandedStep === 5 ? (
              <View style={[styles.imageCardExpanded, { flexDirection: 'column' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <LinearGradient colors={['#fff1f2', '#ffe4e6']} style={[styles.sidebarIconBox, { marginBottom: 0, marginRight: 15 }]}>
                    <Ionicons name="document-text" size={18} color="#e11d48" />
                  </LinearGradient>
                  <View>
                    <Text style={styles.sidebarStepLabel}>STEP 05</Text>
                    <Text style={styles.sidebarTitle}>Legal & KYC</Text>
                  </View>
                </View>

                <View style={styles.imageThemeInputGroup}>
                  <Text style={styles.imageThemeLabel}>GST Number (Optional)</Text>
                  <View style={styles.imageThemeInputWrapper}>
                    <TextInput
                      style={styles.imageThemeInput}
                      placeholder="22AAAAA0000A1Z5"
                      autoCapitalize="characters"
                      value={gstNumber}
                      onChangeText={setGstNumber}
                    />
                  </View>
                </View>

                <View style={styles.imageThemeInputGroup}>
                  <Text style={styles.imageThemeLabel}>Business PAN</Text>
                  <View style={styles.imageThemeInputWrapper}>
                    <TextInput
                      style={styles.imageThemeInput}
                      placeholder="ABCDE1234F"
                      autoCapitalize="characters"
                      value={panNumber}
                      onChangeText={setPanNumber}
                    />
                  </View>
                </View>

                <TouchableOpacity style={[styles.docUploadBtn, { marginTop: 5 }]}>
                  <Ionicons name="cloud-upload" size={16} color="#e11d48" />
                  <Text style={styles.docUploadBtnText}>Upload Trade License / Certificate</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.imageCardCollapsed} onPress={() => setExpandedStep(5)}>
                <View style={[styles.sidebarIconBox, { marginRight: 15, width: 40, height: 40, borderRadius: 12, backgroundColor: '#fff1f2' }]}>
                  <Ionicons name="document-text" size={18} color="#e11d48" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sidebarStepLabel}>STEP 05</Text>
                  <Text style={styles.sidebarTitle}>Legal & Documents</Text>
                  <Text style={styles.sidebarDesc}>Complete your business registration</Text>
                </View>
                <View style={styles.collapsedChevron}>
                  <Ionicons name="chevron-down" size={18} color="#bc36ad" />
                </View>
              </TouchableOpacity>
            )}

            {/* Section 6: Review & Launch */}
            {expandedStep === 6 ? (
              <View style={styles.imageCardExpanded}>
                <View style={styles.cardSidebar}>
                  <View style={[styles.sidebarIconBox, { backgroundColor: '#f0fdf4' }]}>
                    <Ionicons name="rocket" size={20} color="#10b981" />
                  </View>
                  <Text style={styles.sidebarStepLabel}>STEP 06</Text>
                  <Text style={styles.sidebarTitle}>Story & Review</Text>
                  <Text style={styles.sidebarDesc}>Share your business story and review all details</Text>
                </View>
                <View style={styles.cardRightContent}>
                  <View style={styles.imageThemeInputGroup}>
                    <Text style={styles.imageThemeLabel}>Business Description</Text>
                    <View style={styles.imageThemeInputWrapper}>
                      <TextInput
                        style={[styles.imageThemeInput, { height: 100, textAlignVertical: 'top' }]}
                        placeholder="Tell customers about your services..."
                        multiline
                        value={description}
                        onChangeText={setDescription}
                      />
                    </View>
                  </View>
                  <View style={styles.reviewSummaryBox}>
                    <Ionicons name="checkmark-done-circle" size={16} color="#10b981" />
                    <Text style={styles.reviewSummaryText}>Information verified</Text>
                  </View>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.imageCardCollapsed} onPress={() => setExpandedStep(6)}>
                <View style={[styles.sidebarIconBox, { marginRight: 15, width: 40, height: 40, borderRadius: 12, backgroundColor: '#f0fdf4' }]}>
                  <Ionicons name="rocket" size={18} color="#10b981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sidebarStepLabel}>STEP 06</Text>
                  <Text style={styles.sidebarTitle}>Review & Launch</Text>
                  <Text style={styles.sidebarDesc}>Review all details and launch your business</Text>
                </View>
                <View style={styles.collapsedChevron}>
                  <Ionicons name="chevron-down" size={18} color="#bc36ad" />
                </View>
              </TouchableOpacity>
            )}


          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.imageThemeFooter}>
        <TouchableOpacity
          style={[styles.imageThemeSubmit, loading && { opacity: 0.7 }]}
          onPress={() => {
            if (expandedStep < 6) {
              setExpandedStep(expandedStep + 1);
            } else {
              handleSave();
            }
          }}
          disabled={loading}
        >
          <Text style={styles.imageThemeSubmitText}>
            {expandedStep < 6 ? 'Next Step' : 'Register for Free'}
          </Text>
          <Ionicons name={expandedStep < 6 ? 'arrow-forward' : 'rocket'} size={18} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>

      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select {type === 'service' ? 'Service' : 'Product'}</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Ionicons name="close-circle" size={32} color="#94a3b8" />
            </TouchableOpacity>
          </View>
          <View style={styles.modalSearchContainer}>
            <Ionicons name="search" size={20} color="#94a3b8" />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search categories..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <FlatList
            data={categoriesToDisplay}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.categoryItem}
                onPress={() => { setCategory(item); setSubCategory(''); setShowModal(false); setSearchQuery(''); }}
              >
                <Text style={styles.categoryItemText}>{item}</Text>
                {category === item && <Ionicons name="checkmark-circle" size={20} color="#bc36ad" />}
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        </View>
      </Modal>

      <Modal visible={showSubModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Sub-Category</Text>
            <TouchableOpacity onPress={() => setShowSubModal(false)}>
              <Ionicons name="close-circle" size={32} color="#94a3b8" />
            </TouchableOpacity>
          </View>
          <View style={styles.modalSearchContainer}>
            <Ionicons name="search" size={20} color="#94a3b8" />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search subcategories..."
              value={subSearchQuery}
              onChangeText={setSubSearchQuery}
            />
          </View>
          <FlatList
            data={subCategoriesToDisplay}
            keyExtractor={(item) => `${item.subCategory}-${item.parentCategory}`}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.categoryItem}
                onPress={() => handleSubCategorySelect(item)}
              >
                <View>
                  <Text style={styles.categoryItemText}>{item.subCategory}</Text>
                  <Text style={styles.categorySubText}>{item.parentCategory}</Text>
                </View>
                {subCategory === item.subCategory && category === item.parentCategory && <Ionicons name="checkmark-circle" size={20} color="#bc36ad" />}
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        </View>
      </Modal>

      {/* Alarm-style Time Picker Modal */}
      <Modal visible={showTimeModal} transparent animationType="slide">
        <View style={styles.timeModalOverlay}>
          <View style={styles.timeModalContent}>
            <View style={styles.timeModalHeader}>
              <Text style={styles.timeModalTitle}>Set {activeField === 'open' ? 'Opening' : 'Closing'} Time</Text>
              <TouchableOpacity onPress={() => setShowTimeModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.wheelContainer}>
              <FlatList
                data={['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']}
                keyExtractor={(item) => item}
                showsVerticalScrollIndicator={false}
                snapToInterval={50}
                decelerationRate="fast"
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.wheelItem} onPress={() => {
                    const current = weeklyTimings[activeDay][activeField];
                    const parts = current.split(/[: ]/);
                    handleTimeSelect(`${item}:${parts[1]} ${parts[2]}`);
                  }}>
                    <Text style={[styles.wheelText, weeklyTimings[activeDay]?.[activeField].startsWith(item) && styles.wheelTextActive]}>{item}</Text>
                  </TouchableOpacity>
                )}
                style={{ height: 150 }}
              />
              <View style={styles.wheelSep}><Text style={styles.wheelSepText}>:</Text></View>
              <FlatList
                data={['00', '15', '30', '45']}
                keyExtractor={(item) => item}
                showsVerticalScrollIndicator={false}
                snapToInterval={50}
                decelerationRate="fast"
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.wheelItem} onPress={() => {
                    const current = weeklyTimings[activeDay][activeField];
                    const parts = current.split(/[: ]/);
                    handleTimeSelect(`${parts[0]}:${item} ${parts[2]}`);
                  }}>
                    <Text style={[styles.wheelText, weeklyTimings[activeDay]?.[activeField].includes(`:${item}`) && styles.wheelTextActive]}>{item}</Text>
                  </TouchableOpacity>
                )}
                style={{ height: 150 }}
              />
              <View style={styles.wheelSep} />
              <View style={styles.amPmContainer}>
                {['AM', 'PM'].map(p => (
                  <TouchableOpacity key={p} style={[styles.amPmBtn, weeklyTimings[activeDay]?.[activeField].endsWith(p) && styles.amPmBtnActive]} onPress={() => {
                    const current = weeklyTimings[activeDay][activeField];
                    const parts = current.split(' ');
                    handleTimeSelect(`${parts[0]} ${p}`);
                  }}>
                    <Text style={[styles.amPmText, weeklyTimings[activeDay]?.[activeField].endsWith(p) && styles.amPmTextActive]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity style={styles.timeDoneBtn} onPress={() => setShowTimeModal(false)}>
              <Text style={styles.timeDoneText}>DONE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fcfcfd' },
  imageThemeHeader: { backgroundColor: 'white', borderBottomWidth: 1, borderColor: '#f1f5f9' },
  imageThemeNav: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  backCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' },
  headerTextCol: { flex: 1, marginLeft: 15 },
  headerTitleMain: { fontSize: 15, fontWeight: '800', color: '#1e293b' },
  headerProgressText: { fontSize: 11, fontWeight: '800', color: '#bc36ad', marginTop: 1 },
  helpCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  headerProgressTrack: { height: 3, backgroundColor: '#f1f5f9', width: '100%' },
  headerProgressBar: { height: '100%', backgroundColor: '#bc36ad' },
  imageThemeContent: { padding: 18 },
  mainIntro: { marginBottom: 25, marginTop: 10 },
  mainIntroTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b', marginBottom: 6 },
  mainIntroSubtitle: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  imageCardExpanded: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 18,
    flexDirection: 'row',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#bc36ad20',
    shadowColor: '#bc36ad',
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
  },
  cardSidebar: { width: '38%', paddingRight: 15 },
  sidebarIconBox: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#fdf4ff', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  collapsedIconBox: { marginBottom: 0, marginRight: 15, width: 38, height: 38, borderRadius: 12, backgroundColor: '#f8fafc' },
  sidebarStepLabel: { fontSize: 8, fontWeight: '900', color: '#bc36ad', letterSpacing: 0.8, marginBottom: 4 },
  sidebarTitle: { fontSize: 13, fontWeight: '900', color: '#1e293b', marginBottom: 4 },
  sidebarDesc: { fontSize: 9, color: '#94a3b8', fontWeight: '600', lineHeight: 13 },
  cardRightContent: { flex: 1, borderLeftWidth: 1, borderColor: '#f8fafc', paddingLeft: 18 },
  rightHeader: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12 },
  rightAddBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#fdf4ff', alignItems: 'center', justifyContent: 'center' },
  logoUploadBox: {
    height: 110,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#f1f5f9',
    backgroundColor: '#fcfcfd',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
  },
  uploadIconCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', marginBottom: 8, shadowColor: '#000', shadowOpacity: 0.04, elevation: 1 },
  uploadBoxTitle: { fontSize: 11, fontWeight: '800', color: '#bc36ad', marginBottom: 2 },
  uploadBoxSubtitle: { fontSize: 8, color: '#94a3b8', fontWeight: '600', textAlign: 'center' },
  miniImagePreview: { width: 55, height: 55, borderRadius: 12, marginRight: 10, overflow: 'hidden' },
  miniImage: { width: '100%', height: '100%' },
  miniDelete: { position: 'absolute', top: 3, right: 3, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 8, width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  imageThemeInputGroup: { marginBottom: 15 },
  imageThemeLabel: { fontSize: 9, fontWeight: '900', color: '#94a3b8', marginBottom: 8, letterSpacing: 0.5 },
  locationDisplay: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#bc36ad20',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    flex: 1,
    marginLeft: 12,
  },
  coordinatesText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 10,
    color: '#64748b',
    lineHeight: 14,
  },
  closeMapBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#bc36ad',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  imageThemeInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 10 },
  imageThemeInput: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1e293b' },
  imageThemeTypeRow: { flexDirection: 'row', gap: 10, marginTop: 5 },
  imageThemeTypeBtn: { flex: 1, height: 65, borderRadius: 14, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  imageThemeTypeBtnActive: { borderColor: '#bc36ad', backgroundColor: '#fdf4ff' },
  imageThemeTypeBtnText: { fontSize: 9, fontWeight: '800', color: '#64748b', marginTop: 6 },
  imageThemeTypeBtnTextActive: { color: '#bc36ad' },
  checkBadge: { position: 'absolute', top: -4, right: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: '#bc36ad', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'white', zIndex: 1 },
  imageThemeDropdown: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 12 },
  imageThemeDropdownText: { fontSize: 13, fontWeight: '700', color: '#1e293b' },
  imageCardCollapsed: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 5,
    elevation: 1,
  },
  collapsedChevron: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' },
  imageThemeFooter: { padding: 20, backgroundColor: 'white', borderTopWidth: 1, borderColor: '#f1f5f9' },
  imageThemeSubmit: { height: 55, borderRadius: 15, backgroundColor: '#6d28d9', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  imageThemeSubmitText: { color: 'white', fontSize: 15, fontWeight: '800' },
  docUploadBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff1f2', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#fecaca', marginTop: 10 },
  docUploadBtnText: { fontSize: 11, fontWeight: '800', color: '#e11d48' },
  reviewSummaryBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f0fdf4', padding: 12, borderRadius: 12, marginTop: 15 },
  reviewSummaryText: { fontSize: 11, fontWeight: '800', color: '#10b981' },
  planCard: { padding: 15, borderRadius: 15, backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#f1f5f9' },
  planCardActive: { borderColor: '#bc36ad', backgroundColor: '#fdf4ff' },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  planName: { fontSize: 14, fontWeight: '900', color: '#1e293b' },
  planPrice: { fontSize: 13, fontWeight: '900', color: '#bc36ad' },
  planFeature: { fontSize: 10, color: '#64748b', fontWeight: '600', marginBottom: 4 },
  planCheck: { position: 'absolute', top: -5, right: -5, backgroundColor: 'white', borderRadius: 10 },
  paymentSummary: { backgroundColor: '#f8fafc', borderRadius: 15, padding: 15, borderWidth: 1, borderColor: '#f1f5f9' },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  payLabel: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  payValue: { fontSize: 12, color: '#1e293b', fontWeight: '800' },
  payTotal: { borderTopWidth: 1, borderColor: '#e2e8f0', paddingTop: 10, marginTop: 5 },
  payTotalLabel: { fontSize: 13, color: '#1e293b', fontWeight: '900' },
  payTotalValue: { fontSize: 16, color: '#bc36ad', fontWeight: '900' },
  trustBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 15 },
  trustText: { fontSize: 9, fontWeight: '900', color: '#94a3b8', letterSpacing: 1 },
  bestValueBadge: { backgroundColor: '#bc36ad', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  bestValueText: { fontSize: 8, fontWeight: '900', color: 'white' },
  cycleToggleContainer: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 12, padding: 4, marginBottom: 20 },
  cycleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  cycleBtnActive: { backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 1 },
  cycleBtnText: { fontSize: 10, fontWeight: '800', color: '#64748b' },
  cycleBtnTextActive: { color: '#bc36ad' },
  premiumPlanBox: { padding: 18, borderRadius: 20, backgroundColor: '#fcfcfd', borderWidth: 1.5, borderColor: '#f1f5f9' },
  premiumPlanBoxActive: { borderColor: '#bc36ad', backgroundColor: '#fff7ff' },
  planBadgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  planTypeTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  planTypeTagText: { fontSize: 8, fontWeight: '900' },
  planPriceMain: { fontSize: 16, fontWeight: '900', color: '#1e293b' },
  planTitleMain: { fontSize: 18, fontWeight: '900', color: '#1e293b', marginBottom: 12 },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '45%' },
  featureText: { fontSize: 9, fontWeight: '700', color: '#64748b' },
  planSelectedCheck: { position: 'absolute', top: -8, right: -8, width: 24, height: 24, borderRadius: 12, backgroundColor: '#bc36ad', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'white' },
  verifyNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 15, justifyContent: 'center' },
  verifyNoteText: { fontSize: 10, color: '#94a3b8', fontWeight: '600' },
  modalContainer: { flex: 1, backgroundColor: 'white' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 25, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  modalSearchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', margin: 20, paddingHorizontal: 20, height: 60, borderRadius: 20, borderWidth: 1, borderColor: '#f1f5f9' },
  modalSearchInput: { flex: 1, marginLeft: 15, fontSize: 16, fontWeight: '700', color: '#1e293b' },
  categoryItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#f8fafc' },
  categoryItemText: { fontSize: 15, fontWeight: '800', color: '#475569' },
  categorySubText: { fontSize: 12, fontWeight: '600', color: '#94a3b8', marginTop: 2 },
  timeModalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.8)', justifyContent: 'flex-end' },
  timeModalContent: { backgroundColor: 'white', borderTopLeftRadius: 40, borderTopRightRadius: 40, padding: 30, paddingBottom: 50 },
  timeModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 },
  timeModalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  wheelContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 200 },
  wheelItem: { height: 60, justifyContent: 'center', alignItems: 'center', width: 80 },
  wheelText: { fontSize: 28, fontWeight: '700', color: '#cbd5e1' },
  wheelTextActive: { color: '#2563EB', fontWeight: '900', fontSize: 36 },
  wheelSep: { width: 2, height: 40, backgroundColor: '#e2e8f0', marginHorizontal: 10 },
  wheelSepText: { fontSize: 32, fontWeight: '900', color: '#f1f5f9' },
  amPmContainer: { marginLeft: 20, gap: 15 },
  amPmBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 15, backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#f1f5f9' },
  amPmBtnActive: { backgroundColor: '#bc36ad', borderColor: '#bc36ad' },
  amPmText: { fontSize: 16, fontWeight: '900', color: '#94a3b8' },
  amPmTextActive: { color: 'white' },
  timeDoneBtn: { marginTop: 40, height: 65, borderRadius: 20, backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 15, elevation: 5 },
  timeDoneText: { color: 'white', fontSize: 16, fontWeight: '900', letterSpacing: 2 },
  modernVegToggle: { flexDirection: 'row', alignItems: 'center', marginTop: 10, backgroundColor: '#f0fdf4', padding: 15, borderRadius: 15, borderWidth: 1, borderColor: '#dcfce7' },
  modernVegCircle: { width: 20, height: 20, borderWidth: 2, borderColor: '#10b981', borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  modernVegCircleActive: { backgroundColor: 'white' },
  modernVegDot: { width: 10, height: 10, backgroundColor: '#10b981', borderRadius: 5 },
  modernVegText: { fontSize: 14, fontWeight: '800', color: '#166534' },
});
// Update vegDot opacity in vegCircleActive logic if needed, but I'll just use conditional rendering or simple style