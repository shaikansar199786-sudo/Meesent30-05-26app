import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { auth, db } from '../../services/firebase';
import { BACKEND_CONFIG } from '../../config/backend';
import { doc, getDoc, updateDoc, onSnapshot, collection, query, where, deleteDoc, addDoc, serverTimestamp, limit, orderBy, getDocs } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { signOut } from 'firebase/auth';
import Toast from 'react-native-toast-message';
import * as ImagePicker from 'expo-image-picker';
import razorpayService from '../../services/razorpay.service';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { PINCODES } from '../../data/pincodes';

export default function JobsProfileScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>({
    name: 'Rahul Sharma',
    email: 'rahulsharma@gmail.com',
    phone: '+91 98765 43210',
    verified: true
  });
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [updating, setUpdating] = useState(false);
  const [postedJobsModalVisible, setPostedJobsModalVisible] = useState(false);

  // Real-time Counts
  const [appliedCount, setAppliedCount] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [favCount, setFavCount] = useState(0);
  const [postedJobsCount, setPostedJobsCount] = useState(0);
  const [postedJobs, setPostedJobs] = useState<any[]>([]);
  const [userPincode, setUserPincode] = useState<string | null>(null);
  const [pincodeAds, setPincodeAds] = useState<any[]>([]);
  
  // Ad posting state
  const [adModalVisible, setAdModalVisible] = useState(false);
  const [adFormModalVisible, setAdFormModalVisible] = useState(false);
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adPincodes, setAdPincodes] = useState<string[]>([]);
  const [pincodeQuery, setPincodeQuery] = useState('');
  const [pincodeSuggestions, setPincodeSuggestions] = useState<any[]>([]);
  const [adTitle, setAdTitle] = useState('Special Ad');
  const [adDescription, setAdDescription] = useState('Special Targeted Advertisement');
  const [adLoading, setAdLoading] = useState(false);

  // New targeting selection states
  const [targetType, setTargetType] = useState<'pincode' | 'district' | 'state'>('pincode');
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [districtQuery, setDistrictQuery] = useState('');
  const [stateQuery, setStateQuery] = useState('');
  const [districtSuggestions, setDistrictSuggestions] = useState<string[]>([]);
  const [stateSuggestions, setStateSuggestions] = useState<string[]>([]);

  // Unique list of districts and states derived from PINCODES data (limited to AP and Telangana)
  const uniqueStates = React.useMemo(() => {
    return ['Andhra Pradesh', 'Telangana'];
  }, []);

  const uniqueDistricts = React.useMemo(() => {
    const allowedStates = uniqueStates.map(s => s.toLowerCase());
    return Array.from(
      new Set(
        PINCODES
          .filter(item => allowedStates.includes(item.state.toLowerCase()))
          .map(item => item.city)
      )
    ).sort();
  }, [uniqueStates]);

  // Filter districts suggestion (show all when query is empty to act as dropdown)
  useEffect(() => {
    if (!districtQuery) {
      setDistrictSuggestions(uniqueDistricts);
      return;
    }
    const queryLower = districtQuery.toLowerCase();
    const filtered = uniqueDistricts.filter(dist => 
      dist.toLowerCase().includes(queryLower)
    );
    setDistrictSuggestions(filtered);
  }, [districtQuery, uniqueDistricts]);

  // Filter states suggestion (show all when query is empty to act as dropdown)
  useEffect(() => {
    if (!stateQuery) {
      setStateSuggestions(uniqueStates);
      return;
    }
    const queryLower = stateQuery.toLowerCase();
    const filtered = uniqueStates.filter(st => 
      st.toLowerCase().includes(queryLower)
    );
    setStateSuggestions(filtered);
  }, [stateQuery, uniqueStates]);

  const handleTargetTypeChange = (type: 'pincode' | 'district' | 'state') => {
    setTargetType(type);
    setAdPincodes([]);
    setSelectedDistrict(null);
    setSelectedState(null);
    setDistrictQuery('');
    setStateQuery('');
    setPincodeQuery('');
  };

  const handleSelectDistrict = (district: string) => {
    setSelectedDistrict(district);
    setDistrictQuery('');
    setDistrictSuggestions([]);
    
    // Filter matching pincodes
    const matches = PINCODES.filter(p => p.city.toLowerCase() === district.toLowerCase()).map(p => p.pincode);
    setAdPincodes(matches);
  };

  const handleSelectState = (stateName: string) => {
    setSelectedState(stateName);
    setStateQuery('');
    setStateSuggestions([]);
    
    // Filter matching pincodes
    const matches = PINCODES.filter(p => p.state.toLowerCase() === stateName.toLowerCase()).map(p => p.pincode);
    setAdPincodes(matches);
  };

  const getTargetSummary = () => {
    if (targetType === 'district' && selectedDistrict) {
      return `District-wide: ${selectedDistrict} (${adPincodes.length} pincodes)`;
    }
    if (targetType === 'state' && selectedState) {
      return `State-wide: ${selectedState} (${adPincodes.length} pincodes)`;
    }
    return `${adPincodes.length} Targeted Pincodes`;
  };

  useEffect(() => {
    if (!pincodeQuery) {
      setPincodeSuggestions([]);
      return;
    }
    const queryLower = pincodeQuery.toLowerCase();
    const allowedStates = ['andhra pradesh', 'telangana'];
    const filtered = PINCODES.filter(item => 
      allowedStates.includes(item.state.toLowerCase()) &&
      (item.pincode.startsWith(queryLower) || 
      item.city.toLowerCase().includes(queryLower) ||
      item.area.toLowerCase().includes(queryLower))
    ).slice(0, 5);
    setPincodeSuggestions(filtered);
  }, [pincodeQuery]);

  // Payment history state
  const [paymentHistoryModalVisible, setPaymentHistoryModalVisible] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(false);

  // Resume builder state
  const [resumeBuilderModalVisible, setResumeBuilderModalVisible] = useState(false);
  const [resumeData, setResumeData] = useState({
    // Personal Info
    fullName: '',
    phoneNumber: '',
    email: '',
    location: '',
    
    // Professional Summary
    careerObjective: '',
    
    // Education
    educations: [] as Array<{
      collegeName: string;
      degree: string;
      branch: string;
      startYear: string;
      endYear: string;
      percentage: string;
    }>,
    
    // Skills
    skills: '',
    
    // Experience
    experiences: [] as Array<{
      companyName: string;
      role: string;
      duration: string;
      description: string;
    }>,
  });

  useEffect(() => {
    fetchProfile();
    
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    // Real-time listener for Applied Jobs
    const qApplied = query(collection(db, 'job_applications'), where('userId', '==', userId));
    const unsubscribeApplied = onSnapshot(qApplied, (snapshot) => {
      setAppliedCount(snapshot.size);
    });

    // Real-time listener for Saved Jobs
    const qSaved = query(collection(db, 'saved_jobs'), where('userId', '==', userId));
    const unsubscribeSaved = onSnapshot(qSaved, (snapshot) => {
      setSavedCount(snapshot.size);
    });

    // Real-time listener for Favorite Jobs
    const qFav = query(collection(db, 'favorite_jobs'), where('userId', '==', userId));
    const unsubscribeFav = onSnapshot(qFav, (snapshot) => {
      setFavCount(snapshot.size);
    });

    // Real-time listener for Posted Jobs
    const qPosted = query(collection(db, 'jobs'), where('postedBy', '==', userId));
    const unsubscribePosted = onSnapshot(qPosted, (snapshot) => {
      setPostedJobsCount(snapshot.size);
      const jobs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as any);
      setPostedJobs(jobs);
      
      // Get pincode from most recent job if available
      if (jobs.length > 0 && jobs[0].pincode) {
        setUserPincode(jobs[0].pincode);
        
        // Fetch pincode ads based on user's pincode
        const qAds = query(
          collection(db, 'pincode_ads'),
          where('pincode', '==', jobs[0].pincode),
          where('status', '==', 'active'),
          limit(5)
        );
        const unsubscribeAds = onSnapshot(qAds, (adsSnapshot) => {
          const ads = adsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as any);
          setPincodeAds(ads.slice(0, 5)); // Show max 5 ads
        });
      }
    });

    return () => {
      unsubscribeApplied();
      unsubscribeSaved();
      unsubscribeFav();
      unsubscribePosted();
    };
  }, []);

  const fetchProfile = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const docSnap = await getDoc(doc(db, 'users', userId));
      if (docSnap.exists()) {
        const data = docSnap.data();
        const profileData = {
          name: data.name || 'Rahul Sharma',
          email: data.email || auth.currentUser?.email || 'rahulsharma@gmail.com',
          phone: data.phoneNumber || '+91 98765 43210',
          verified: data.isVerified !== undefined ? data.isVerified : true,
        };
        setProfile(profileData);
        setEditName(profileData.name);
        setEditPhone(profileData.phone);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!editName || !editPhone) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Please fill in all fields' });
      return;
    }

    setUpdating(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        name: editName,
        phoneNumber: editPhone
      });

      setProfile({ ...profile, name: editName, phone: editPhone });
      setEditModalVisible(false);
      Toast.show({ type: 'success', text1: 'Success', text2: 'Profile updated successfully' });
    } catch (error: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'Failed to update profile' });
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    console.log('Delete button pressed for job:', jobId);
    
    // Direct deletion without confirmation for testing
    try {
      console.log('Attempting direct delete for job:', jobId);
      const jobRef = doc(db, 'jobs', jobId);
      await deleteDoc(jobRef);
      console.log('Job deleted successfully');
      Toast.show({ type: 'success', text1: 'Success', text2: 'Job deleted successfully' });
    } catch (error: any) {
      console.error('Delete error:', error);
      console.error('Error details:', JSON.stringify(error));
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'Failed to delete job' });
    }
  };

  const handleAddPostPayment = async () => {
    const totalAmount = adPincodes.length * 99;
    try {
      Toast.show({ type: 'info', text1: 'Creating Payment Link', text2: 'Please wait...' });
      
      // createPaymentLink now returns the URL string directly (no backend required)
      const paymentUrl = await razorpayService.createPaymentLink(totalAmount, 'Post Your Special Ad');
      
      // Save payment record to Firestore
      const userId = auth.currentUser?.uid;
      if (userId) {
        await addDoc(collection(db, 'payments'), {
          userId,
          amount: totalAmount,
          currency: 'INR',
          description: 'Post Your Special Ad',
          paymentLinkUrl: paymentUrl,
          status: 'pending',
          createdAt: serverTimestamp(),
        });
      }
      
      // Open payment link in browser
      const supported = await Linking.canOpenURL(paymentUrl);
      if (supported) {
        await Linking.openURL(paymentUrl);
        Toast.show({ 
          type: 'info', 
          text1: 'Payment Initiated', 
          text2: 'Complete payment in browser. After payment, click "I have completed payment" to proceed.' 
        });
      } else {
        throw new Error('Cannot open browser for payment');
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      
      let errorMessage = 'Failed to create payment';
      const message = typeof error?.message === 'string' ? error.message : String(error);
      const isBackendOffline = message.includes('Backend server is not running') || message.includes('Network request failed') || message.includes('Failed to fetch');
      
      if (isBackendOffline) {
        errorMessage = 'Payment server is currently offline.';
      } else if (message) {
        errorMessage = message;
      }
      
      if (!isBackendOffline) {
        Toast.show({ type: 'error', text1: 'Payment Error', text2: errorMessage });
      }
      
      // Fall back to simulated payment
      Alert.alert(
        isBackendOffline ? 'Payment Server Offline' : 'Payment Error',
        isBackendOffline 
          ? 'The payment backend is offline. Would you like to use simulated payment (Free) for testing?'
          : `${errorMessage}\n\nUse simulated payment instead for testing?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Use Simulated',
            onPress: () => {
              setAdModalVisible(false);
              handleSubmitAd();
            }
          }
        ]
      );
    }
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled) {
        setAdImage(result.assets[0].uri);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to pick image' });
    }
  };

  const handleSubmitAd = async () => {
    if (!adImage || adPincodes.length === 0) {
      Toast.show({ type: 'error', text1: 'Missing Fields', text2: 'Please upload an ad image and select targeted areas' });
      return;
    }

    setAdLoading(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      await addDoc(collection(db, 'pincode_ads'), {
        imageUrl: adImage,
        pincode: adPincodes[0] || '', // First pincode (string) for backward compatibility
        pincodes: adPincodes,  // Multiple pincodes (string array)
        title: adTitle || 'Special Ad',
        description: adDescription || 'Special Targeted Advertisement',
        userId,
        status: 'active',
        createdAt: serverTimestamp(),
      });

      Toast.show({ type: 'success', text1: 'Success', text2: 'Ad posted successfully' });
      setAdFormModalVisible(false);
      setAdImage(null);
      setAdPincodes([]);
      setPincodeQuery('');
      setAdTitle('Special Ad');
      setAdDescription('Special Targeted Advertisement');

      // Reset target states
      setTargetType('pincode');
      setSelectedDistrict(null);
      setSelectedState(null);
      setDistrictQuery('');
      setStateQuery('');
    } catch (error: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'Failed to post ad' });
    } finally {
      setAdLoading(false);
    }
  };

  // Payment history functions
  const fetchPaymentHistory = async () => {
    setPaymentHistoryLoading(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const q = query(
        collection(db, 'payments'),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);
      const payments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      // Sort by createdAt in descending order (client-side)
      const sortedPayments = payments.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() ? a.createdAt.toDate().getTime() : 0;
        const dateB = b.createdAt?.toDate?.() ? b.createdAt.toDate().getTime() : 0;
        return dateB - dateA;
      });
      
      setPaymentHistory(sortedPayments);
      setPaymentHistoryModalVisible(true);
    } catch (error) {
      console.error('Error fetching payment history:', error);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to fetch payment history' });
    } finally {
      setPaymentHistoryLoading(false);
    }
  };

  // Resume builder functions
  const handleSaveResume = async () => {
    if (!resumeData.fullName || !resumeData.email || !resumeData.phoneNumber) {
      Toast.show({ type: 'error', text1: 'Missing Fields', text2: 'Please fill required fields (Full Name, Email, Phone)' });
      return;
    }

    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      await addDoc(collection(db, 'resumes'), {
        userId,
        ...resumeData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      Toast.show({ type: 'success', text1: 'Success', text2: 'Resume saved successfully' });
      setResumeBuilderModalVisible(false);
      setResumeData({
        fullName: '',
        phoneNumber: '',
        email: '',
        location: '',
        careerObjective: '',
        educations: [],
        skills: '',
        experiences: [],
      });
    } catch (error: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'Failed to save resume' });
    }
  };

  const addExperience = () => {
    setResumeData({
      ...resumeData,
      experiences: [...resumeData.experiences, {
        companyName: '',
        role: '',
        duration: '',
        description: '',
      }]
    });
  };

  const removeExperience = (index: number) => {
    setResumeData({
      ...resumeData,
      experiences: resumeData.experiences.filter((_, i) => i !== index)
    });
  };

  const updateExperience = (index: number, field: string, value: string) => {
    const updatedExperiences = [...resumeData.experiences];
    updatedExperiences[index] = {
      ...updatedExperiences[index],
      [field]: value
    };
    setResumeData({
      ...resumeData,
      experiences: updatedExperiences
    });
  };

  const addEducation = () => {
    setResumeData({
      ...resumeData,
      educations: [...resumeData.educations, {
        collegeName: '',
        degree: '',
        branch: '',
        startYear: '',
        endYear: '',
        percentage: '',
      }]
    });
  };

  const removeEducation = (index: number) => {
    setResumeData({
      ...resumeData,
      educations: resumeData.educations.filter((_, i) => i !== index)
    });
  };

  const updateEducation = (index: number, field: string, value: string) => {
    const updatedEducations = [...resumeData.educations];
    updatedEducations[index] = {
      ...updatedEducations[index],
      [field]: value
    };
    setResumeData({
      ...resumeData,
      educations: updatedEducations
    });
  };

  const handleDownloadResume = async () => {
    if (!resumeData.fullName || !resumeData.email || !resumeData.phoneNumber) {
      Toast.show({ type: 'error', text1: 'Missing Fields', text2: 'Please fill required fields (Full Name, Email, Phone)' });
      return;
    }

    try {
      Toast.show({ type: 'info', text1: 'Generating PDF', text2: 'Please wait...' });

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 3px solid #bc36ad; padding-bottom: 20px; margin-bottom: 30px; }
            .name { font-size: 32px; font-weight: bold; color: #1e293b; margin-bottom: 10px; }
            .contact-info { font-size: 14px; color: #64748b; margin-top: 10px; line-height: 1.8; }
            .section { margin-top: 30px; }
            .section-title { font-size: 20px; font-weight: bold; color: #bc36ad; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px; }
            .content { font-size: 14px; line-height: 1.6; color: #475569; }
            .skills-list { margin-top: 15px; display: flex; flex-wrap: wrap; gap: 8px; }
            .skill { background: #f1f5f9; padding: 8px 16px; border-radius: 20px; font-size: 13px; color: #334155; font-weight: 500; }
            .education-item { margin-bottom: 15px; }
            .education-item .degree { font-weight: bold; font-size: 15px; color: #1e293b; }
            .education-item .college { color: #64748b; font-size: 14px; }
            .education-item .details { color: #94a3b8; font-size: 13px; margin-top: 5px; }
            .experience-item { margin-bottom: 20px; padding-left: 20px; border-left: 3px solid #bc36ad; }
            .experience-item .company { font-weight: bold; font-size: 16px; color: #1e293b; }
            .experience-item .role { color: #bc36ad; font-size: 14px; font-weight: 500; margin-top: 5px; }
            .experience-item .duration { color: #64748b; font-size: 13px; margin-top: 5px; }
            .experience-item .description { color: #475569; font-size: 14px; margin-top: 10px; line-height: 1.6; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="name">${resumeData.fullName}</div>
            <div class="contact-info">
              ${resumeData.email} | ${resumeData.phoneNumber} ${resumeData.location ? '| ' + resumeData.location : ''}
            </div>
          </div>

          ${resumeData.careerObjective ? `
          <div class="section">
            <div class="section-title">Career Objective</div>
            <div class="content">${resumeData.careerObjective.replace(/\n/g, '<br>')}</div>
          </div>
          ` : ''}

          ${resumeData.experiences && resumeData.experiences.length > 0 ? `
          <div class="section">
            <div class="section-title">Experience</div>
            ${resumeData.experiences.map(exp => `
              <div class="experience-item">
                <div class="company">${exp.companyName}</div>
                <div class="role">${exp.role}</div>
                <div class="duration">${exp.duration}</div>
                <div class="description">${exp.description.replace(/\n/g, '<br>')}</div>
              </div>
            `).join('')}
          </div>
          ` : ''}

          ${resumeData.educations && resumeData.educations.length > 0 ? `
          <div class="section">
            <div class="section-title">Education</div>
            ${resumeData.educations.map(edu => `
              <div class="education-item">
                <div class="degree">${edu.degree} ${edu.branch ? 'in ' + edu.branch : ''}</div>
                <div class="college">${edu.collegeName}</div>
                <div class="details">${edu.startYear} - ${edu.endYear} ${edu.percentage ? '| ' + edu.percentage : ''}</div>
              </div>
            `).join('')}
          </div>
          ` : ''}

          ${resumeData.skills ? `
          <div class="section">
            <div class="section-title">Skills</div>
            <div class="skills-list">
              ${resumeData.skills?.split(',').map(skill => `<span class="skill">${skill.trim()}</span>`).join('') ?? ''}
            </div>
          </div>
          ` : ''}
        </body>
        </html>
      `;

      const file = await Print.printToFileAsync({ html });
      
      await Sharing.shareAsync(file.uri);

      Toast.show({ type: 'success', text1: 'Success', text2: 'Resume PDF generated successfully' });
    } catch (error: any) {
      console.error('Error generating PDF:', error);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to generate PDF' });
    }
  };

  const menuItems = [
    { id: 'profile', label: 'My Profile', sub: 'Personal information and profile settings', icon: 'person-outline', color: '#bc36ad' },
    { id: 'upgradeSeeker', label: 'Urgent Hiring', sub: 'Unlock exclusive jobs & get hired faster', icon: 'flash-outline', color: '#d97706', route: 'UpgradeSeeker' },
    { id: 'genuineVerification', label: 'Genuine Verification', sub: 'Get verified badge • Build trust • Higher ranking', icon: 'shield-checkmark-outline', color: '#10b981', route: 'GenuineVerification' },
    { id: 'postJob', label: 'Post a Job', sub: 'Reach the right talent — free to post!', icon: 'add-circle-outline', color: '#10b981', route: 'PostJob' },
    { id: 'posted', label: 'Job Posted', sub: `View your posted jobs (${postedJobsCount})`, icon: 'briefcase-outline', color: '#bc36ad' },
    { id: 'apps', label: 'My Applications', sub: 'Track your job applications', icon: 'document-text-outline', color: '#bc36ad' },
    { id: 'paymentHistory', label: 'Payment History', sub: 'View all your payment records', icon: 'receipt-outline', color: '#059669' },
    { id: 'resumeBuilder', label: 'Resume Builder', sub: 'Create and manage your resume', icon: 'create-outline', color: '#2563EB' },
    { id: 'help', label: 'Help & Support', sub: 'Get assistance and FAQ', icon: 'help-circle-outline', color: '#bc36ad', route: 'HelpSupport' },
    { id: 'privacy', label: 'Privacy Policy', sub: 'Read our privacy policy', icon: 'shield-checkmark-outline', color: '#bc36ad', route: 'PrivacyPolicy' },
    { id: 'terms', label: 'Terms & Conditions', sub: 'Read our terms of service', icon: 'document-text-outline', color: '#bc36ad', route: 'TermsConditions' },
  ];

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#bc36ad" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        
        {/* Top App Bar */}
        <View style={styles.appBar}>
          <Text style={styles.logoText}>Messent Jobs</Text>
          <View style={styles.appBarIcons}>
            <TouchableOpacity style={styles.iconContainer}>
              <Ionicons name="notifications-outline" size={26} color="#333" />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>3</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconContainer} onPress={() => {}}>
              <Ionicons name="settings-outline" size={26} color="#333" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}>
          
          {/* Profile Card */}
          <LinearGradient
            colors={['#dfe9ff', '#eef3ff', '#ffffff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.profileCard}
          >
            <View style={styles.profileHeader}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatarPlaceholder}>
                   <Ionicons name="person" size={40} color="white" />
                </View>
                <TouchableOpacity style={styles.editIconBadge}>
                  <Ionicons name="pencil" size={14} color="#2563EB" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{profile.name}</Text>
                {profile.verified && (
                  <View style={styles.verifiedBadge}>
                    <Ionicons name="checkmark-circle" size={14} color="white" />
                    <Text style={styles.verifiedText}>Verified</Text>
                  </View>
                )}
                <Text style={styles.profileSubText}>{profile.email}</Text>
                <Text style={styles.profileSubText}>{profile.phone}</Text>
              </View>

              <TouchableOpacity 
                onPress={() => setEditModalVisible(true)}
                style={styles.editBtn}
              >
                <Ionicons name="create-outline" size={16} color="#bc36ad" />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Add Post Banner */}
          <TouchableOpacity 
            style={styles.addPostBanner}
            onPress={() => setAdFormModalVisible(true)}
          >
            <LinearGradient
              colors={['#bc36ad', '#8b2a7f']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.bannerGradient}
            >
              <View style={styles.bannerContent}>
                <View style={styles.bannerLeft}>
                  <Ionicons name="megaphone" size={28} color="#fff" />
                  <View style={styles.bannerTextContainer}>
                    <Text style={styles.bannerTitle}>Post your special ads</Text>
                    <Text style={styles.bannerSubtitle}>Reach targeted candidates at ₹99/pincode</Text>
                  </View>
                </View>
                <View style={styles.bannerRight}>
                  <Ionicons name="chevron-forward" size={24} color="#fff" />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Quick Stats Row - Real Time Specialized for Jobs */}
          <View style={styles.statsRow}>
            <StatCard icon="briefcase" label="Applied" value={appliedCount} color="#bc36ad" />
            <StatCard icon="bookmark" label="Saved" value={savedCount} color="#34d399" />
            <StatCard icon="heart" label="Favorites" value={favCount} color="#ef4444" />
            <StatCard icon="add-circle" label="Posted" value={postedJobsCount} color="#f59e0b" />
          </View>

          {/* Menu Items List */}
          <View style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity 
                key={item.id} 
                style={styles.menuItem}
                onPress={() => {
                  if (item.id === 'posted') {
                    setPostedJobsModalVisible(true);
                  } else if (item.id === 'apps') {
                    // Navigate to Applications screen
                    const parent = navigation.getParent();
                    if (parent) {
                      parent.navigate('Applications' as any);
                    }
                  } else if (item.id === 'paymentHistory') {
                    fetchPaymentHistory();
                  } else if (item.id === 'resumeBuilder') {
                    setResumeBuilderModalVisible(true);
                  } else if (item.route) {
                    // Navigate to parent stack navigator
                    const parent = navigation.getParent();
                    if (parent) {
                      parent.navigate(item.route as any);
                    }
                  }
                }}
              >
                <View style={[styles.menuIconWrapper, { backgroundColor: item.color + '10' }]}>
                  <Ionicons name={item.icon as any} size={22} color={item.color} />
                </View>
                <View style={styles.menuTextContainer}>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Text style={styles.menuSub}>{item.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
              </TouchableOpacity>
            ))}

            <TouchableOpacity onPress={handleLogout} style={[styles.menuItem, styles.logoutItem]}>
              <View style={styles.logoutIconWrapper}>
                <Ionicons name="log-out-outline" size={22} color="#ef4444" />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={[styles.menuLabel, { color: '#ef4444' }]}>Logout</Text>
                <Text style={styles.menuSub}>Sign out from your account</Text>
              </View>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </SafeAreaView>

      {/* Edit Profile Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Jobs Profile</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close-circle" size={32} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput style={styles.textInput} value={editName} onChangeText={setEditName} placeholder="Enter your name" />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <TextInput style={styles.textInput} value={editPhone} onChangeText={setEditPhone} placeholder="Enter phone number" keyboardType="phone-pad" />
              </View>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile} disabled={updating}>
                {updating ? <ActivityIndicator color="white" /> : <Text style={styles.saveBtnText}>Update Profile</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Posted Jobs Modal */}
      <Modal visible={postedJobsModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>My Posted Jobs</Text>
              <TouchableOpacity onPress={() => setPostedJobsModalVisible(false)}>
                <Ionicons name="close-circle" size={32} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              {postedJobs.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="briefcase-outline" size={48} color="#94a3b8" />
                  <Text style={styles.emptyStateText}>No jobs posted yet</Text>
                  <Text style={styles.emptyStateSub}>Post your first job to get started</Text>
                </View>
              ) : (
                postedJobs.map((job) => (
                  <View key={job.id} style={styles.jobCard}>
                    <View style={styles.jobCardHeader}>
                      <View style={styles.jobCardTitleContainer}>
                        <Text style={styles.jobTitle}>{job.title}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: job.status === 'Active' ? '#dcfce7' : '#f1f5f9' }]}>
                          <Text style={[styles.statusText, { color: job.status === 'Active' ? '#166534' : '#64748b' }]}>
                            {job.status === 'Active' ? '● Active' : '● Inactive'}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity 
                        style={styles.deleteJobBtn}
                        onPress={() => handleDeleteJob(job.id)}
                      >
                        <Ionicons name="trash-outline" size={18} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                    
                    <View style={styles.jobDetailRow}>
                      <Ionicons name="business" size={14} color="#64748b" />
                      <Text style={styles.jobDetailText}>{job.company}</Text>
                    </View>
                    
                    <View style={styles.jobDetailRow}>
                      <Ionicons name="grid" size={14} color="#64748b" />
                      <Text style={styles.jobDetailText}>{job.category}</Text>
                    </View>
                    
                    <View style={styles.jobDetailRow}>
                      <Ionicons name="cash" size={14} color="#64748b" />
                      <Text style={styles.jobDetailText}>{job.salary} {job.salaryType}</Text>
                    </View>

                    <View style={styles.jobDetailRow}>
                      <Ionicons name="location" size={14} color="#64748b" />
                      <Text style={styles.jobDetailText}>{job.location}</Text>
                    </View>

                    <View style={styles.jobDetailRow}>
                      <Ionicons name="calendar" size={14} color="#64748b" />
                      <Text style={styles.jobDetailText}>
                        Posted: {job.createdAt ? new Date(job.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                      </Text>
                    </View>

                    <View style={styles.applicantsSection}>
                      <View style={styles.applicantsHeader}>
                        <Ionicons name="people" size={16} color="#bc36ad" />
                        <Text style={styles.applicantsTitle}>Applicants ({job.applicationsCount || 0})</Text>
                      </View>
                      {job.applicationsCount > 0 ? (
                        <Text style={styles.viewApplicantsText}>Tap to view applicant details</Text>
                      ) : (
                        <Text style={styles.noApplicantsText}>No applicants yet</Text>
                      )}
                    </View>

                    {job.isGenuineVerified && (
                      <View style={styles.jobVerifiedBadge}>
                        <Ionicons name="shield-checkmark" size={12} color="#10b981" />
                        <Text style={styles.verifiedBadgeText}>Genuine Verified</Text>
                      </View>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Post Payment Modal */}
      <Modal visible={adModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Post your special ads</Text>
              <TouchableOpacity onPress={() => {
                setAdModalVisible(false);
                setAdFormModalVisible(true);
              }}>
                <Ionicons name="arrow-back-circle" size={32} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View style={styles.paymentInfo}>
              <View style={styles.priceTag}>
                <Text style={styles.price}>₹{adPincodes.length * 99}</Text>
              </View>
              <Text style={styles.paymentTitle}>Special Targeted Advertisement</Text>
              <Text style={styles.paymentDesc}>
                Your ad will be visible to users in targeted areas.
                {"\n"}({getTargetSummary()})
              </Text>
              
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                  <Text style={styles.featureText}>Visible to users in target locations</Text>
                </View>
                <View style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                  <Text style={styles.featureText}>Display on job home page</Text>
                </View>
                <View style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                  <Text style={styles.featureText}>30 days visibility</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity style={styles.payBtn} onPress={handleAddPostPayment}>
              <Text style={styles.payBtnText}>Pay ₹{adPincodes.length * 99} & Continue</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.payBtn, { backgroundColor: '#64748b', marginTop: 10 }]} 
              onPress={async () => {
                // Update the most recent payment status to success
                try {
                  const userId = auth.currentUser?.uid;
                  if (userId) {
                    const q = query(
                      collection(db, 'payments'),
                      where('userId', '==', userId)
                    );
                    const snapshot = await getDocs(q);
                    if (!snapshot.empty) {
                      const payments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
                      
                      // Sort by createdAt in descending order (client-side) to get most recent
                      const sortedPayments = payments.sort((a, b) => {
                        const dateA = a.createdAt?.toDate?.() ? a.createdAt.toDate().getTime() : 0;
                        const dateB = b.createdAt?.toDate?.() ? b.createdAt.toDate().getTime() : 0;
                        return dateB - dateA;
                      });
                      
                      if (sortedPayments.length > 0) {
                        const mostRecentPayment = sortedPayments[0];
                        await updateDoc(doc(db, 'payments', mostRecentPayment.id), {
                          status: 'success',
                          updatedAt: serverTimestamp(),
                        });
                      }
                    }
                  }
                } catch (error) {
                  console.error('Error updating payment status:', error);
                }
                
                setAdModalVisible(false);
                handleSubmitAd();
              }}
            >
              <Text style={styles.payBtnText}>I have completed payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Ad Form Modal */}
      <Modal visible={adFormModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Post your special ads</Text>
              <TouchableOpacity onPress={() => setAdFormModalVisible(false)}>
                <Ionicons name="close-circle" size={32} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Ad Image (Banner)</Text>
                <TouchableOpacity style={styles.imageUploadBox} onPress={handlePickImage}>
                  {adImage ? (
                    <Image source={{ uri: adImage }} style={styles.uploadedImage} />
                  ) : (
                    <View style={styles.uploadPlaceholder}>
                      <Ionicons name="image" size={32} color="#94a3b8" />
                      <Text style={styles.uploadText}>Tap to upload image</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Targeting Option</Text>
                <View style={styles.targetTypeContainer}>
                  <TouchableOpacity 
                    style={[styles.targetTypeBtn, targetType === 'pincode' && styles.targetTypeBtnActive]}
                    onPress={() => handleTargetTypeChange('pincode')}
                  >
                    <Ionicons name="pin" size={14} color={targetType === 'pincode' ? 'white' : '#64748b'} />
                    <Text style={[styles.targetTypeBtnText, targetType === 'pincode' && styles.targetTypeBtnTextActive]}>Pincodes</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.targetTypeBtn, targetType === 'district' && styles.targetTypeBtnActive]}
                    onPress={() => handleTargetTypeChange('district')}
                  >
                    <Ionicons name="business" size={14} color={targetType === 'district' ? 'white' : '#64748b'} />
                    <Text style={[styles.targetTypeBtnText, targetType === 'district' && styles.targetTypeBtnTextActive]}>District</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.targetTypeBtn, targetType === 'state' && styles.targetTypeBtnActive]}
                    onPress={() => handleTargetTypeChange('state')}
                  >
                    <Ionicons name="map" size={14} color={targetType === 'state' ? 'white' : '#64748b'} />
                    <Text style={[styles.targetTypeBtnText, targetType === 'state' && styles.targetTypeBtnTextActive]}>State</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {targetType === 'pincode' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Target Pincodes</Text>
                  <TextInput 
                    style={styles.textInput} 
                    value={pincodeQuery} 
                    onChangeText={setPincodeQuery} 
                    placeholder="Search by pincode, area or city" 
                    keyboardType="default"
                  />

                  {/* Suggestions List */}
                  {pincodeSuggestions.length > 0 && (
                    <View style={styles.suggestionsContainer}>
                      {pincodeSuggestions.map((item, index) => (
                        <TouchableOpacity
                          key={`${item.pincode}-${item.area}-${index}`}
                          style={styles.suggestionItem}
                          onPress={() => {
                            if (!adPincodes.includes(item.pincode)) {
                              setAdPincodes([...adPincodes, item.pincode]);
                            }
                            setPincodeQuery('');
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



                  {/* Selected Pincodes Chips */}
                  {adPincodes.length > 0 && (
                    <>
                      <View style={styles.chipsContainer}>
                        {adPincodes.map((pin, index) => {
                          const detail = PINCODES.find(p => p.pincode === pin);
                          return (
                            <View key={`${pin}-${index}`} style={styles.chip}>
                              <Text style={styles.chipText}>
                                {pin} {detail ? `(${detail.city})` : ''}
                              </Text>
                              <TouchableOpacity
                                style={styles.chipRemoveBtn}
                                onPress={() => setAdPincodes(adPincodes.filter(p => p !== pin))}
                              >
                                <Ionicons name="close-circle" size={16} color="#475569" />
                              </TouchableOpacity>
                            </View>
                          );
                        })}
                      </View>
                      <View style={styles.inlinePricingContainer}>
                        <Ionicons name="wallet-outline" size={16} color="#10b981" />
                        <Text style={styles.inlinePricingText}>
                          Total Amount: <Text style={styles.inlinePricingValue}>₹{adPincodes.length * 99}</Text> (₹99 per pincode)
                        </Text>
                      </View>
                    </>
                  )}
                </View>
              )}

              {targetType === 'district' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Target District</Text>
                  {selectedDistrict ? (
                    <>
                      <View style={styles.selectedAreaCard}>
                        <Ionicons name="business" size={24} color="#bc36ad" />
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.selectedAreaName}>{selectedDistrict} District</Text>
                          <Text style={styles.selectedAreaSub}>{adPincodes.length} pincodes included</Text>
                        </View>
                        <TouchableOpacity 
                          style={styles.clearAreaBtn}
                          onPress={() => handleTargetTypeChange('district')}
                        >
                          <Ionicons name="close-circle" size={24} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.inlinePricingContainer}>
                        <Ionicons name="wallet-outline" size={16} color="#10b981" />
                        <Text style={styles.inlinePricingText}>
                          Total Amount: <Text style={styles.inlinePricingValue}>₹{adPincodes.length * 99}</Text> (₹99 per pincode)
                        </Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <TextInput 
                        style={styles.textInput} 
                        value={districtQuery} 
                        onChangeText={setDistrictQuery} 
                        placeholder="Search district (e.g. Hyderabad, Rangareddy)" 
                      />
                      {districtSuggestions.length > 0 && (
                        <View style={styles.suggestionsContainer}>
                          <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 180 }}>
                            {districtSuggestions.map((dist) => (
                              <TouchableOpacity
                                key={dist}
                                style={styles.suggestionItem}
                                onPress={() => handleSelectDistrict(dist)}
                              >
                                <Ionicons name="business-outline" size={16} color="#475569" style={{ marginRight: 8 }} />
                                <Text style={styles.suggestionText}>{dist}</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </>
                  )}
                </View>
              )}

              {targetType === 'state' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Target State</Text>
                  {selectedState ? (
                    <>
                      <View style={styles.selectedAreaCard}>
                        <Ionicons name="map" size={24} color="#bc36ad" />
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.selectedAreaName}>{selectedState} State</Text>
                          <Text style={styles.selectedAreaSub}>{adPincodes.length} pincodes included</Text>
                        </View>
                        <TouchableOpacity 
                          style={styles.clearAreaBtn}
                          onPress={() => handleTargetTypeChange('state')}
                        >
                          <Ionicons name="close-circle" size={24} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.inlinePricingContainer}>
                        <Ionicons name="wallet-outline" size={16} color="#10b981" />
                        <Text style={styles.inlinePricingText}>
                          Total Amount: <Text style={styles.inlinePricingValue}>₹{adPincodes.length * 99}</Text> (₹99 per pincode)
                        </Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <TextInput 
                        style={styles.textInput} 
                        value={stateQuery} 
                        onChangeText={setStateQuery} 
                        placeholder="Search state (e.g. Telangana, Andhra Pradesh)" 
                      />
                      {stateSuggestions.length > 0 && (
                        <View style={styles.suggestionsContainer}>
                          <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 180 }}>
                            {stateSuggestions.map((st) => (
                              <TouchableOpacity
                                key={st}
                                style={styles.suggestionItem}
                                onPress={() => handleSelectState(st)}
                              >
                                <Ionicons name="map-outline" size={16} color="#475569" style={{ marginRight: 8 }} />
                                <Text style={styles.suggestionText}>{st}</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </>
                  )}
                </View>
              )}

              {adPincodes.length > 0 && (
                <View style={styles.pricingSummaryCard}>
                  <View style={styles.pricingSummaryRow}>
                    <Text style={styles.pricingSummaryLabel}>Pincodes Targeted:</Text>
                    <Text style={styles.pricingSummaryValue}>{adPincodes.length}</Text>
                  </View>
                  <View style={styles.pricingSummaryRow}>
                    <Text style={styles.pricingSummaryLabel}>Rate per Pincode:</Text>
                    <Text style={styles.pricingSummaryValue}>₹99</Text>
                  </View>
                  <View style={[styles.pricingSummaryRow, styles.pricingTotalRow]}>
                    <Text style={styles.pricingTotalLabel}>Total Amount:</Text>
                    <Text style={styles.pricingTotalValue}>₹{adPincodes.length * 99}</Text>
                  </View>
                </View>
              )}

              <TouchableOpacity 
                style={[styles.saveBtn, adPincodes.length === 0 && { backgroundColor: '#cbd5e1' }]} 
                onPress={() => {
                  if (!adImage) {
                    Toast.show({ type: 'error', text1: 'Missing Image', text2: 'Please upload an ad banner image' });
                    return;
                  }
                  if (adPincodes.length === 0) {
                    Toast.show({ type: 'error', text1: 'No Areas Selected', text2: 'Please select at least one targeted pincode, district or state' });
                    return;
                  }
                  setAdFormModalVisible(false);
                  setAdModalVisible(true);
                }}
                disabled={adPincodes.length === 0}
              >
                <Text style={styles.saveBtnText}>
                  Proceed to Payment (₹{adPincodes.length * 99})
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Payment History Modal */}
      <Modal visible={paymentHistoryModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment History</Text>
              <TouchableOpacity onPress={() => setPaymentHistoryModalVisible(false)}>
                <Ionicons name="close-circle" size={32} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {paymentHistoryLoading ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#bc36ad" />
                <Text style={styles.loadingText}>Loading payment history...</Text>
              </View>
            ) : paymentHistory.length === 0 ? (
              <View style={styles.centerContainer}>
                <Ionicons name="receipt-outline" size={60} color="#cbd5e1" />
                <Text style={styles.emptyText}>No payment history</Text>
                <Text style={styles.emptySubText}>Your payment history will appear here</Text>
              </View>
            ) : (
              <ScrollView style={styles.paymentHistoryList}>
                {paymentHistory.map((payment) => (
                  <View key={payment.id} style={styles.paymentHistoryItem}>
                    <View style={styles.paymentHistoryInfo}>
                      <Text style={styles.paymentAmount}>₹{payment.amount}</Text>
                      <Text style={styles.paymentDate}>
                        {payment.createdAt?.toDate?.() 
                          ? new Date(payment.createdAt.toDate()).toLocaleDateString() 
                          : 'Unknown date'}
                      </Text>
                    </View>
                    <View style={styles.paymentStatus}>
                      <View style={[styles.paymentStatusBadge, { backgroundColor: payment.status === 'success' ? '#10b981' : '#f59e0b' }]}>
                        <Text style={styles.paymentStatusText}>{payment.status || 'completed'}</Text>
                      </View>
                      <Text style={styles.paymentDescription}>{payment.description || 'Payment'}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Resume Builder Modal - Full Screen */}
      <Modal visible={resumeBuilderModalVisible} animationType="slide" transparent={false}>
        <SafeAreaView style={styles.fullScreenContainer} edges={['top']}>
          <StatusBar style="dark" />
          
          {/* Header */}
          <View style={styles.fullScreenHeader}>
            <TouchableOpacity onPress={() => setResumeBuilderModalVisible(false)}>
              <Ionicons name="arrow-back" size={28} color="#333" />
            </TouchableOpacity>
            <Text style={styles.fullScreenTitle}>Resume Builder</Text>
            <View style={{ width: 28 }} />
          </View>

          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            style={{ flex: 1 }}
          >
            <ScrollView 
              style={styles.resumeForm}
              contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
            >
            {/* Personal Info Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Full Name *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter your full name"
                value={resumeData.fullName}
                onChangeText={(text) => setResumeData({ ...resumeData, fullName: text })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Phone Number *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter your phone number"
                value={resumeData.phoneNumber}
                onChangeText={(text) => setResumeData({ ...resumeData, phoneNumber: text })}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Email *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter your email"
                value={resumeData.email}
                onChangeText={(text) => setResumeData({ ...resumeData, email: text })}
                keyboardType="email-address"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Location</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter your location"
                value={resumeData.location}
                onChangeText={(text) => setResumeData({ ...resumeData, location: text })}
              />
            </View>

            {/* Professional Summary Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Career Objective</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>About Me / Career Objective</Text>
              <TextInput
                style={[styles.formInput, styles.textArea]}
                placeholder="Write a brief summary about yourself and your career goals"
                value={resumeData.careerObjective}
                onChangeText={(text) => setResumeData({ ...resumeData, careerObjective: text })}
                multiline
                numberOfLines={4}
              />
            </View>

            {/* Education Section */}
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Education</Text>
                <TouchableOpacity style={styles.addButton} onPress={addEducation}>
                  <Ionicons name="add" size={20} color="#2563EB" />
                </TouchableOpacity>
              </View>
            </View>

            {resumeData.educations.map((edu, index) => (
              <View key={index} style={styles.experienceCard}>
                <View style={styles.experienceCardHeader}>
                  <Text style={styles.experienceCardTitle}>Education {index + 1}</Text>
                  <TouchableOpacity style={styles.removeButton} onPress={() => removeEducation(index)}>
                    <Ionicons name="close" size={18} color="#ef4444" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>College Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter your college/university name"
                    value={edu.collegeName}
                    onChangeText={(text) => updateEducation(index, 'collegeName', text)}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Degree</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter your degree (e.g., B.Tech, MCA)"
                    value={edu.degree}
                    onChangeText={(text) => updateEducation(index, 'degree', text)}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Branch</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter your branch/specialization"
                    value={edu.branch}
                    onChangeText={(text) => updateEducation(index, 'branch', text)}
                  />
                </View>

                <View style={styles.row}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.formLabel}>Start Year</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="YYYY"
                      value={edu.startYear}
                      onChangeText={(text) => updateEducation(index, 'startYear', text)}
                      keyboardType="numeric"
                      maxLength={4}
                    />
                  </View>

                  <View style={[styles.formGroup, { flex: 1, marginLeft: 10 }]}>
                    <Text style={styles.formLabel}>End Year</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="YYYY"
                      value={edu.endYear}
                      onChangeText={(text) => updateEducation(index, 'endYear', text)}
                      keyboardType="numeric"
                      maxLength={4}
                    />
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Percentage / CGPA</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter your percentage or CGPA"
                    value={edu.percentage}
                    onChangeText={(text) => updateEducation(index, 'percentage', text)}
                  />
                </View>
              </View>
            ))}

            {resumeData.educations.length === 0 && (
              <View style={styles.emptyExperience}>
                <Text style={styles.emptyExperienceText}>No education added yet</Text>
                <Text style={styles.emptyExperienceSub}>Tap + to add your first education</Text>
              </View>
            )}

            {/* Skills Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Skills</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Skills List</Text>
              <TextInput
                style={[styles.formInput, styles.textArea]}
                placeholder="Enter your skills (comma separated)"
                value={resumeData.skills}
                onChangeText={(text) => setResumeData({ ...resumeData, skills: text })}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Experience Section */}
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Experience</Text>
                <TouchableOpacity style={styles.addButton} onPress={addExperience}>
                  <Ionicons name="add" size={20} color="#2563EB" />
                </TouchableOpacity>
              </View>
            </View>

            {resumeData.experiences.map((exp, index) => (
              <View key={index} style={styles.experienceCard}>
                <View style={styles.experienceCardHeader}>
                  <Text style={styles.experienceCardTitle}>Experience {index + 1}</Text>
                  <TouchableOpacity style={styles.removeButton} onPress={() => removeExperience(index)}>
                    <Ionicons name="close" size={18} color="#ef4444" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Company Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter company name"
                    value={exp.companyName}
                    onChangeText={(text) => updateExperience(index, 'companyName', text)}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Role</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter your role/job title"
                    value={exp.role}
                    onChangeText={(text) => updateExperience(index, 'role', text)}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Duration</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g., 2 years, Jan 2020 - Dec 2022"
                    value={exp.duration}
                    onChangeText={(text) => updateExperience(index, 'duration', text)}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Description</Text>
                  <TextInput
                    style={[styles.formInput, styles.textArea]}
                    placeholder="Describe your responsibilities and achievements"
                    value={exp.description}
                    onChangeText={(text) => updateExperience(index, 'description', text)}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>
            ))}

            {resumeData.experiences.length === 0 && (
              <View style={styles.emptyExperience}>
                <Text style={styles.emptyExperienceText}>No experience added yet</Text>
                <Text style={styles.emptyExperienceSub}>Tap + to add your first experience</Text>
              </View>
            )}

            <View style={styles.fullScreenButtonContainer}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveResume}>
                <Text style={styles.saveBtnText}>Save Resume</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: '#2563EB', marginTop: 10 }]} onPress={handleDownloadResume}>
                <Text style={styles.saveBtnText}>Save as PDF</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const StatCard = ({ icon, label, value, color }: any) => (
  <TouchableOpacity style={styles.statCard}>
    <View style={[styles.statIconWrapper, { backgroundColor: color + '15' }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdfdfd' },
  safeArea: { flex: 1 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  appBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15 },
  logoText: { fontSize: 24, fontWeight: '900', color: '#bc36ad', letterSpacing: -1 },
  appBarIcons: { flexDirection: 'row', gap: 15 },
  iconContainer: { position: 'relative', padding: 4 },
  badge: { position: 'absolute', top: 0, right: 0, backgroundColor: '#bc36ad', width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'white' },
  badgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
  profileCard: { marginHorizontal: 20, borderRadius: 24, padding: 20, marginTop: 5 },
  profileHeader: { flexDirection: 'row', alignItems: 'center' },
  avatarContainer: { position: 'relative' },
  avatarPlaceholder: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'white' },
  editIconBadge: { position: 'absolute', bottom: -2, right: -2, backgroundColor: 'white', padding: 5, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  profileInfo: { marginLeft: 15, flex: 1 },
  profileName: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2563EB', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, alignSelf: 'flex-start', marginTop: 4, marginBottom: 6 },
  verifiedText: { color: 'white', fontSize: 10, fontWeight: 'bold', marginLeft: 4 },
  profileSubText: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  editBtn: { backgroundColor: '#F8FAFC', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  editBtnText: { color: '#2563EB', fontSize: 12, fontWeight: '900', marginLeft: 4 },
  
  // Add Post Button Styles
  addPostBanner: { marginHorizontal: 20, marginTop: 15, borderRadius: 16, overflow: 'hidden', shadowColor: '#bc36ad', shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  bannerGradient: { padding: 20 },
  bannerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  bannerTextContainer: { marginLeft: 15, flex: 1 },
  bannerTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  bannerSubtitle: { fontSize: 13, color: '#e0e0e0' },
  bannerRight: { flexDirection: 'row', alignItems: 'center' },
  bannerPrice: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginRight: 8 },
  
  // Payment Modal Styles
  paymentInfo: { alignItems: 'center', paddingVertical: 20 },
  priceTag: { backgroundColor: '#dcfce7', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, marginBottom: 15 },
  price: { fontSize: 28, fontWeight: 'bold', color: '#166534' },
  paymentTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 8, textAlign: 'center' },
  paymentDesc: { fontSize: 12, color: '#64748b', textAlign: 'center', marginBottom: 20 },
  featuresList: { width: '100%', gap: 12 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  payBtn: { backgroundColor: '#bc36ad', height: 55, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  payBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  
  // Ad Form Styles
  imageUploadBox: { height: 150, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#e2e8f0', backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  uploadedImage: { width: '100%', height: '100%' },
  uploadPlaceholder: { alignItems: 'center' },
  uploadText: { fontSize: 12, color: '#94a3b8', marginTop: 8 },
  
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 25, gap: 10 },
  statCard: { flex: 1, backgroundColor: 'white', borderRadius: 20, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9' },
  statIconWrapper: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  statValue: { fontSize: 16, fontWeight: '900', color: '#1e293b' },
  statLabel: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' },
  menuContainer: { marginTop: 25, marginHorizontal: 20, backgroundColor: 'white', borderRadius: 24, padding: 10, borderWidth: 1, borderColor: '#f1f5f9' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#f8fafc' },
  menuIconWrapper: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  menuTextContainer: { flex: 1 },
  menuLabel: { fontSize: 14, fontWeight: '900', color: '#1e293b' },
  menuSub: { fontSize: 10, color: '#94a3b8', fontWeight: '600', marginTop: 2 },
  logoutItem: { borderBottomWidth: 0 },
  logoutIconWrapper: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#fee2e2', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, minHeight: 350 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  modalForm: { gap: 15 },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#475569' },
  textInput: { backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 15, height: 50, fontSize: 16 },
  saveBtn: { backgroundColor: '#bc36ad', height: 55, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  
  // Posted Jobs Modal Styles
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyStateText: { fontSize: 16, fontWeight: 'bold', color: '#64748b', marginTop: 15 },
  emptyStateSub: { fontSize: 12, color: '#94a3b8', marginTop: 5 },
  jobCard: { backgroundColor: '#f8fafc', borderRadius: 16, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: '#e2e8f0' },
  jobCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  jobCardTitleContainer: { flex: 1 },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start', marginTop: 4 },
  statusText: { fontSize: 8, fontWeight: 'bold' },
  deleteJobBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#fee2e2', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  jobDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  jobDetailText: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  applicantsSection: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: '#e2e8f0' },
  applicantsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  applicantsTitle: { fontSize: 12, fontWeight: 'bold', color: '#1e293b' },
  viewApplicantsText: { fontSize: 11, color: '#bc36ad', fontWeight: '600' },
  noApplicantsText: { fontSize: 11, color: '#94a3b8', fontWeight: '500' },
  jobVerifiedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#dcfce7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start', marginTop: 8 },
  verifiedBadgeText: { fontSize: 10, fontWeight: 'bold', color: '#166534', marginLeft: 4 },

  // Payment History Modal Styles
  paymentHistoryList: { flex: 1, width: '100%' },
  paymentHistoryItem: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  paymentHistoryInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  paymentAmount: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  paymentDate: { fontSize: 12, color: '#64748b' },
  paymentStatus: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  paymentStatusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  paymentStatusText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
  paymentDescription: { fontSize: 12, color: '#64748b', fontWeight: '500' },

  // Resume Builder Modal Styles
  fullScreenContainer: { flex: 1, backgroundColor: '#fdfdfd' },
  fullScreenHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  fullScreenTitle: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  fullScreenButtonContainer: { paddingHorizontal: 20, paddingBottom: 30, paddingTop: 20 },
  resumeForm: { flex: 1, width: '100%' },
  sectionHeader: { marginTop: 20, marginBottom: 15 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#bc36ad', marginBottom: 10 },
  row: { flexDirection: 'row' },
  formGroup: { marginBottom: 15 },
  formLabel: { fontSize: 14, fontWeight: 'bold', color: '#475569', marginBottom: 8 },
  formInput: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#1e293b' },
  textArea: { height: 100, textAlignVertical: 'top' },
  addButton: { backgroundColor: '#dbeafe', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  experienceCard: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 15, marginBottom: 15, borderWidth: 1, borderColor: '#e2e8f0' },
  experienceCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  experienceCardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  removeButton: { backgroundColor: '#fee2e2', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  emptyExperience: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 30, alignItems: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: '#e2e8f0' },
  emptyExperienceText: { fontSize: 16, fontWeight: 'bold', color: '#64748b', marginBottom: 5 },
  emptyExperienceSub: { fontSize: 13, color: '#94a3b8' },

  // Common Modal Styles
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { fontSize: 14, color: '#64748b', marginTop: 12 },
  emptyText: { fontSize: 16, fontWeight: 'bold', color: '#64748b', marginTop: 15 },
  emptySubText: { fontSize: 12, color: '#94a3b8', marginTop: 5 },

  // Pincode Suggestions and Chips Styles
  suggestionsContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 4,
    maxHeight: 200,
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
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 20,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 4,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e40af',
  },
  chipRemoveBtn: {
    padding: 2,
  },
  targetTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginVertical: 4,
  },
  targetTypeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#f8fafc',
  },
  targetTypeBtnActive: {
    backgroundColor: '#bc36ad',
    borderColor: '#bc36ad',
  },
  targetTypeBtnText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: 'bold',
  },
  targetTypeBtnTextActive: {
    color: 'white',
  },
  selectedAreaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#fdf2f8',
    borderWidth: 1,
    borderColor: '#fbcfe8',
    marginVertical: 4,
  },
  selectedAreaName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#8b2a7f',
  },
  selectedAreaSub: {
    fontSize: 12,
    color: '#bc36ad',
    marginTop: 2,
  },
  clearAreaBtn: {
    padding: 4,
  },
  pricingSummaryCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginVertical: 8,
    gap: 6,
  },
  pricingSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingSummaryLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  pricingSummaryValue: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  pricingTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 8,
    marginTop: 4,
  },
  pricingTotalLabel: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '900',
  },
  pricingTotalValue: {
    fontSize: 16,
    color: '#10b981',
    fontWeight: '900',
  },
  inlinePricingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
    gap: 6,
  },
  inlinePricingText: {
    fontSize: 13,
    color: '#065f46',
    fontWeight: '500',
  },
  inlinePricingValue: {
    fontWeight: 'bold',
    fontSize: 14,
  },
});
