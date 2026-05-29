import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
  StyleSheet,
  Alert,
  Switch,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import Toast from 'react-native-toast-message';
import { LinearGradient } from 'expo-linear-gradient';

const AP_DISTRICTS = [
  'Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Krishna', 'Kurnool',
  'Prakasam', 'Srikakulam', 'Sri Potti Sriramulu Nellore', 'Visakhapatnam',
  'Vizianagaram', 'West Godavari', 'YSR Kadapa', 'Parvathipuram Manyam',
  'Alluri Sitharama Raju', 'Anakapalli', 'Kakinada', 'Konaseema', 'Eluru',
  'NTR', 'Bapatla', 'Palnadu', 'Nandyal', 'Sri Sathya Sai', 'Annamayya', 'Tirupati'
];
const TELANGANA_DISTRICTS = [
  'Adilabad', 'Bhadradri Kothagudem', 'Hanumakonda', 'Hyderabad', 'Jagtial',
  'Jangaon', 'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy',
  'Karimnagar', 'Khammam', 'Kumuram Bheem Asifabad', 'Mahabubabad', 'Mahabubnagar',
  'Mancherial', 'Medak', 'Medchal-Malkajgiri', 'Mulugu', 'Nagarkurnool', 'Nalgonda',
  'Narayanpet', 'Nirmal', 'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Ranga Reddy',
  'Sangareddy', 'Siddipet', 'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri'
];
const ALL_LOCATIONS = [...AP_DISTRICTS, ...TELANGANA_DISTRICTS].sort();

const JOB_CATEGORIES = [
  'Private Jobs', // Only private jobs - Government jobs come from admin panel
  'Software Development', 'Graphic Design', 'Digital Marketing',
  'Sales & Marketing', 'Customer Support', 'Accounting',
  'Teaching/Education', 'Construction/Civil', 'Other'
];

const JOB_TYPES = ['Full Time', 'Part Time', 'Contract', 'Freelance', 'Internship', 'Work From Home'];
const SALARY_TYPES = ['Per Month', 'Per Year', 'Per Hour', 'Project Basis'];

// Custom Input Field Component
const InputField = ({ label, icon, placeholder, value, onChangeText, required = true, isDropdown = false, rightContent = null, onDropdownPress = undefined, ...rest }: any) => (
  <View style={styles.inputWrapper}>
    <Text style={styles.inputLabel}>{label} {required && <Text style={{ color: '#bc36ad' }}>*</Text>}</Text>
    <TouchableOpacity
      activeOpacity={isDropdown ? 0.7 : 1}
      onPress={isDropdown ? onDropdownPress : undefined}
      style={styles.inputContainer}
    >
      <View style={styles.inputIconBox}>
        <Ionicons name={icon} size={18} color="#bc36ad" />
      </View>
      {isDropdown ? (
        <Text style={[styles.inputField, !value && { color: '#94a3b8' }]}>
          {value || placeholder}
        </Text>
      ) : (
        <TextInput
          style={styles.inputField}
          placeholder={placeholder}
          placeholderTextColor="#94a3b8"
          value={value}
          onChangeText={onChangeText}
          {...rest}
        />
      )}
      {isDropdown ? (
        <Ionicons name="chevron-down" size={20} color="#64748b" style={{ paddingRight: 10 }} />
      ) : rightContent ? (
        <View style={{ paddingRight: 10 }}>{rightContent}</View>
      ) : null}
    </TouchableOpacity>
  </View>
);
export default function PostJobScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Private Jobs'); // Default to Private Jobs
  const [jobType, setJobType] = useState('');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [salaryType, setSalaryType] = useState('Per Month');
  const [experience, setExperience] = useState('');
  const [description, setDescription] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);

  const [activeModal, setActiveModal] = useState<'' | 'category' | 'jobType' | 'salaryType' | 'location'>('');
  const [isTopVisibility, setIsTopVisibility] = useState(false);
  const [searchDistrictQuery, setSearchDistrictQuery] = useState('');
  const [selectedState, setSelectedState] = useState<'Andhra Pradesh' | 'Telangana' | null>(null);

  const handlePostJob = async () => {
    if (!title || !category || !location || !salary || !description || !company || !jobType || !address || !pincode) {
      Alert.alert('Missing Details', 'Please fill in all the required fields (including Full Address and Pincode) to continue.');
      return;
    }

    const hasPaidFeatures = isTopVisibility;

    if (hasPaidFeatures) {
      let message = 'Upgrade to get premium features:\n';
      if (isTopVisibility) message += '• Top Visibility: ₹99/month\n';
      message += '\nProceed with payment?';

      Alert.alert(
        'Premium Features',
        message,
        [
          { text: 'Post for Free instead', onPress: () => submitJob(false) },
          { text: 'Pay & Post', onPress: () => processPaymentAndPost() }
        ]
      );
    } else {
      submitJob(false);
    }
  };

  const processPaymentAndPost = async () => {
    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      await submitJob(true);
    } catch (error: any) {
      Alert.alert('Payment Error', 'Failed to process payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitJob = async (isPaid: boolean) => {
    setLoading(true);
    const userId = auth.currentUser?.uid;

    try {
      await addDoc(collection(db, 'jobs'), {
        title,
        category,
        jobType,
        location,
        address,
        pincode,
        salary,
        salaryType,
        experience,
        description,
        company,
        postedBy: userId,
        source: 'User',
        isPaid: isPaid,
        isTopVisibility: isPaid && isTopVisibility,
        status: 'Active',
        isVerified: false,
        createdAt: serverTimestamp(),
        applicationsCount: 0
      });

      Toast.show({
        type: 'success',
        text1: isPaid ? 'Job Posted with Premium!' : 'Job Posted Free!',
        text2: isPaid ? 'Your job has premium features now.' : 'Your job is now live on the portal.',
      });
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to post job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* App Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Post a Job</Text>
          <Text style={styles.headerSubtitle}>Reach the right talent. <Text style={{ color: '#bc36ad' }}>It's free to post!</Text></Text>
        </View>
        <TouchableOpacity style={styles.savedDraftsBtn}>
          <Ionicons name="document-text-outline" size={16} color="#bc36ad" />
          <Text style={styles.savedDraftsText}>Saved Drafts</Text>
          <View style={styles.draftBadge}><Text style={styles.draftBadgeText}>3</Text></View>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 + insets.bottom }}>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Basic Information</Text>
              <Text style={styles.sectionSubtitle}>Tell us about your job opening</Text>
            </View>
            <Text style={styles.requiredText}>* Required</Text>
          </View>

          <View style={styles.formGrid}>
            <InputField
              label="Company Name" icon="business" placeholder="e.g. Meesent Technologies"
              value={company} onChangeText={setCompany}
              rightContent={<Ionicons name="checkmark-circle-outline" size={20} color="#10b981" />}
            />

            <InputField
              label="Job Title" icon="briefcase" placeholder="e.g. Senior React Developer"
              value={title} onChangeText={setTitle}
              rightContent={<Text style={styles.charCount}>{title.length}/80</Text>}
            />

            <View style={styles.row}>
              <View style={styles.halfWidth}>
                <InputField
                  label="Category" icon="grid" placeholder="Select Category"
                  value={category} isDropdown={true} onDropdownPress={() => setActiveModal('category')}
                />
              </View>
              <View style={styles.halfWidth}>
                <InputField
                  label="Job Type" icon="time" placeholder="Select Job Type"
                  value={jobType} isDropdown={true} onDropdownPress={() => setActiveModal('jobType')}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.halfWidth}>
                <InputField
                  label="Location (Region)" icon="location" placeholder="Select Region"
                  value={location} isDropdown={true} onDropdownPress={() => setActiveModal('location')}
                />
              </View>
              <View style={styles.halfWidth}>
                <InputField
                  label="Experience Required" icon="person" placeholder="e.g. 2 - 5 Years"
                  value={experience} onChangeText={setExperience}
                />
              </View>
            </View>

            <InputField
              label="Full Address / Area" icon="map" placeholder="e.g. KPHB Colony, Kukatpally"
              value={address} onChangeText={setAddress}
            />

            <InputField
              label="Pincode" icon="location" placeholder="e.g. 500072"
              value={pincode} onChangeText={setPincode}
              keyboardType="numeric"
              maxLength={6}
            />

            {/* Salary Range with inner dropdown */}
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Salary Range <Text style={{ color: '#bc36ad' }}>*</Text></Text>
              <View style={styles.salaryContainer}>
                <View style={styles.inputIconBox}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#bc36ad' }}>₹</Text>
                </View>
                <TextInput
                  style={[styles.inputField, { flex: 1 }]}
                  placeholder="e.g. ₹50,000 - ₹80,000"
                  placeholderTextColor="#94a3b8"
                  value={salary}
                  onChangeText={setSalary}
                />
                <View style={styles.verticalDivider} />
                <TouchableOpacity style={styles.salaryTypeBtn} onPress={() => setActiveModal('salaryType')}>
                  <Text style={styles.salaryTypeText}>{salaryType}</Text>
                  <Ionicons name="chevron-down" size={16} color="#64748b" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Rich Text Area */}
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Job Description <Text style={{ color: '#bc36ad' }}>*</Text></Text>
              <View style={styles.textAreaContainer}>
                <View style={styles.textAreaHeader}>
                  <View style={[styles.inputIconBox, { backgroundColor: '#fdf4ff', width: 32, height: 32, borderRadius: 8 }]}>
                    <Ionicons name="document-text" size={16} color="#bc36ad" />
                  </View>
                </View>
                <TextInput
                  style={styles.textAreaInput}
                  placeholder="Describe the role, responsibilities, and requirements in detail..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  textAlignVertical="top"
                  value={description}
                  onChangeText={setDescription}
                />
                <View style={styles.textAreaFooter}>
                  <View style={styles.richTextTools}>
                    <TouchableOpacity style={styles.toolBtn}><Text style={{ fontWeight: '900', color: '#64748b' }}>B</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.toolBtn}><Ionicons name="list" size={20} color="#64748b" /></TouchableOpacity>
                    <TouchableOpacity style={styles.toolBtn}><Ionicons name="list-circle" size={20} color="#64748b" /></TouchableOpacity>
                    <TouchableOpacity style={styles.toolBtn}><Ionicons name="link" size={18} color="#64748b" /></TouchableOpacity>
                  </View>
                  <Text style={styles.charCount}>{description.length}/5000</Text>
                </View>
              </View>
            </View>

          </View>

          {/* Top Visibility Upgrade Card */}
          <LinearGradient colors={['#faf5ff', '#fdf4ff']} style={styles.upgradeCard}>
            <View style={styles.upgradeIconCol}>
              <View style={styles.rocketBg}>
                <Ionicons name="rocket" size={32} color="white" style={{ transform: [{ rotate: '45deg' }] }} />
              </View>
            </View>
            <View style={styles.upgradeContent}>
              <Text style={styles.upgradeTitle}>Top Visibility Upgrade</Text>
              <View style={styles.upgradeTags}>
                <View style={styles.priceTag}><Text style={styles.priceTagText}>₹99</Text></View>
                <Text style={styles.daysText}>30 Days</Text>
              </View>
              <Text style={styles.upgradeDesc}>Pin your job on the top of the list and get 10x more reach from relevant job seekers.</Text>
            </View>
            <Switch
              value={isTopVisibility}
              onValueChange={setIsTopVisibility}
              trackColor={{ false: '#cbd5e1', true: '#bc36ad' }}
              thumbColor={'#fff'}
              style={{ transform: [{ scaleX: 1.2 }, { scaleY: 1.2 }] }}
            />
          </LinearGradient>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Sticky Footer */}
      <View style={styles.stickyFooter}>
        <View style={styles.footerInner}>
          <View style={styles.verifiedBox}>
            <Ionicons name="shield-checkmark" size={24} color="#10b981" />
            <View style={{ marginLeft: 8 }}>
              <Text style={styles.verifiedTitle}>100% Verified Employers</Text>
              <Text style={styles.verifiedDesc}>Your job will be visible to trusted candidates</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.postBtn, loading && { opacity: 0.7 }]}
            onPress={handlePostJob}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="white" /> : (
              <>
                <Text style={styles.postBtnText}>
                  {isTopVisibility ? 'Pay & Post Job' : 'Post Job for Free'}
                </Text>
                <View style={styles.postBtnArrow}>
                  <Ionicons name="arrow-forward" size={16} color="#bc36ad" />
                </View>
              </>
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.footerBottomLinks}>
          <Ionicons name="lock-closed" size={12} color="#64748b" />
          <Text style={styles.footerLinkText}>Secure. Fast. Easy</Text>
          <Text style={styles.footerLinkDot}>•</Text>
          <Text style={styles.footerLinkText}>Verified Employer Network</Text>
        </View>
      </View>

      {/* Reusable Dropdown Modal */}
      <Modal visible={activeModal !== ''} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {activeModal === 'location' && selectedState !== null && (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedState(null);
                      setSearchDistrictQuery('');
                    }}
                    style={{ marginRight: 4, padding: 4 }}
                  >
                    <Ionicons name="arrow-back" size={24} color="#bc36ad" />
                  </TouchableOpacity>
                )}
                <Text style={styles.modalTitle}>
                  {activeModal === 'location'
                    ? (selectedState === null ? 'Select State' : `${selectedState} Districts`)
                    : `Select ${activeModal === 'category' ? 'Category' : activeModal === 'jobType' ? 'Job Type' : 'Salary Type'}`
                  }
                </Text>
              </View>
              <TouchableOpacity onPress={() => {
                setActiveModal('');
                setSelectedState(null);
                setSearchDistrictQuery('');
              }}>
                <Ionicons name="close-circle" size={32} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {activeModal === 'location' && selectedState === null ? (
              /* Region Selection Screen */
              <View style={styles.stateSelectionContainer}>
                <Text style={styles.stateHelpText}>Select a region to choose the exact location:</Text>
                <View style={styles.stateCardsColumn}>
                  {/* Andhra Pradesh */}
                  <TouchableOpacity
                    style={[styles.stateWideCard, { borderColor: '#fbcfe8', backgroundColor: '#fdf2f8' }]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedState('Andhra Pradesh')}
                  >
                    <View style={[styles.stateWideIconBox, { backgroundColor: '#db2777' }]}>
                      <Ionicons name="map" size={24} color="white" />
                    </View>
                    <View style={styles.stateWideTextContent}>
                      <Text style={styles.stateWideTitle}>Andhra Pradesh</Text>
                      <Text style={styles.stateWideSub}>Explore 26 Districts</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#db2777" />
                  </TouchableOpacity>

                  {/* Telangana */}
                  <TouchableOpacity
                    style={[styles.stateWideCard, { borderColor: '#ddd6fe', backgroundColor: '#f5f3ff' }]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedState('Telangana')}
                  >
                    <View style={[styles.stateWideIconBox, { backgroundColor: '#7c3aed' }]}>
                      <Ionicons name="location" size={24} color="white" />
                    </View>
                    <View style={styles.stateWideTextContent}>
                      <Text style={styles.stateWideTitle}>Telangana</Text>
                      <Text style={styles.stateWideSub}>Explore 33 Districts</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#7c3aed" />
                  </TouchableOpacity>

                  {/* Bangalore (Direct Select) */}
                  <TouchableOpacity
                    style={[styles.stateWideCard, { borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' }]}
                    activeOpacity={0.8}
                    onPress={() => {
                      setLocation('Bangalore, Karnataka');
                      setActiveModal('');
                    }}
                  >
                    <View style={[styles.stateWideIconBox, { backgroundColor: '#16a34a' }]}>
                      <Ionicons name="business" size={24} color="white" />
                    </View>
                    <View style={styles.stateWideTextContent}>
                      <Text style={styles.stateWideTitle}>Bangalore</Text>
                      <Text style={styles.stateWideSub}>Karnataka (Direct Select)</Text>
                    </View>
                    <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* Normal FlatList (Categories, JobTypes, or Filtered Districts based on State) */
              <>
                {activeModal === 'location' && selectedState !== null && (
                  <View style={[styles.searchContainer, { marginHorizontal: 0, marginBottom: 15 }]}>
                    <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 14, color: '#1e293b', paddingVertical: 4 }}
                      placeholder={`Search in ${selectedState}...`}
                      placeholderTextColor="#94a3b8"
                      value={searchDistrictQuery}
                      onChangeText={setSearchDistrictQuery}
                    />
                  </View>
                )}

                <FlatList
                  data={
                    activeModal === 'category' ? JOB_CATEGORIES :
                      activeModal === 'jobType' ? JOB_TYPES :
                        activeModal === 'salaryType' ? SALARY_TYPES :
                          (selectedState === 'Andhra Pradesh' ? AP_DISTRICTS : TELANGANA_DISTRICTS)
                            .filter(loc => loc.toLowerCase().includes((searchDistrictQuery || '').toLowerCase()))
                  }
                  keyExtractor={(item) => item}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.modalItem}
                      onPress={() => {
                        if (activeModal === 'category') setCategory(item);
                        if (activeModal === 'jobType') setJobType(item);
                        if (activeModal === 'salaryType') setSalaryType(item);
                        if (activeModal === 'location') setLocation(`${item}, ${selectedState === 'Andhra Pradesh' ? 'AP' : 'Telangana'}`);
                        setActiveModal('');
                        setSelectedState(null);
                        setSearchDistrictQuery('');
                      }}
                    >
                      <Text style={styles.modalItemText}>{item}</Text>
                      <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
                    </TouchableOpacity>
                  )}
                />
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: '#fff',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: { flex: 1, marginLeft: 15 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  headerSubtitle: { fontSize: 13, color: '#64748b', fontWeight: '600', marginTop: 2 },
  savedDraftsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf4ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fae8ff'
  },
  savedDraftsText: { color: '#1e293b', fontSize: 12, fontWeight: '700', marginLeft: 6 },
  draftBadge: { backgroundColor: '#bc36ad', width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', marginLeft: 6 },
  draftBadgeText: { color: 'white', fontSize: 10, fontWeight: '900' },

  wizardContainer: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', position: 'relative' },
  wizardLine: { position: 'absolute', top: 30, left: 35, right: 35, height: 2, backgroundColor: '#f1f5f9', zIndex: -1 },
  wizardStep: { alignItems: 'center', gap: 4, width: '22%' },
  wizardCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  wizardCircleActive: { backgroundColor: '#bc36ad', shadowColor: '#bc36ad', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  wizardCircleText: { fontSize: 12, fontWeight: '900', color: '#94a3b8' },
  wizardCircleTextActive: { color: 'white' },
  wizardLabel: { fontSize: 9, fontWeight: '700', color: '#94a3b8', textAlign: 'center' },
  wizardLabelActive: { color: '#1e293b' },

  scrollView: { flex: 1 },

  sectionHeader: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  sectionSubtitle: { fontSize: 12, color: '#64748b', fontWeight: '500', marginTop: 2 },
  requiredText: { fontSize: 12, fontWeight: '800', color: '#bc36ad' },

  formGrid: { paddingHorizontal: 15, gap: 15 },
  inputWrapper: { gap: 6 },
  inputLabel: { fontSize: 12, fontWeight: '800', color: '#1e293b' },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    backgroundColor: '#ffffff',
    height: 48
  },
  inputIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#fdf4ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    marginRight: 8
  },
  inputField: { flex: 1, fontSize: 13, color: '#1e293b', fontWeight: '600', height: '100%' },
  charCount: { fontSize: 10, color: '#94a3b8', fontWeight: '600' },

  row: { flexDirection: 'row', gap: 10 },
  halfWidth: { flex: 1 },

  salaryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    backgroundColor: '#ffffff',
    height: 48
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  verticalDivider: { width: 1, height: 24, backgroundColor: '#e2e8f0' },
  salaryTypeBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 4 },
  salaryTypeText: { fontSize: 11, fontWeight: '700', color: '#334155' },

  textAreaContainer: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    backgroundColor: '#ffffff',
    padding: 4
  },
  textAreaHeader: { padding: 4 },
  textAreaInput: {
    height: 100,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '500'
  },
  textAreaFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderTopWidth: 1, borderTopColor: '#f8fafc' },
  richTextTools: { flexDirection: 'row', gap: 15 },
  toolBtn: { padding: 4 },

  upgradeCard: {
    marginHorizontal: 15,
    marginVertical: 10,
    borderRadius: 20,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fae8ff'
  },
  upgradeIconCol: { marginRight: 12 },
  rocketBg: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#d946ef', alignItems: 'center', justifyContent: 'center', shadowColor: '#bc36ad', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
  upgradeContent: { flex: 1, paddingRight: 8 },
  upgradeTitle: { fontSize: 14, fontWeight: '900', color: '#1e293b' },
  upgradeTags: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginBottom: 6 },
  priceTag: { backgroundColor: '#fae8ff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  priceTagText: { color: '#bc36ad', fontSize: 10, fontWeight: '900' },
  daysText: { color: '#bc36ad', fontSize: 10, fontWeight: '800' },
  upgradeDesc: { fontSize: 10, color: '#64748b', fontWeight: '500', lineHeight: 14 },

  stickyFooter: {
    position: 'absolute',
    bottom: 0, width: '100%',
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 25 : 10,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 15
  },
  footerInner: { flexDirection: 'row', paddingHorizontal: 15, gap: 10 },
  verifiedBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', padding: 8, borderRadius: 14, borderWidth: 1, borderColor: '#f1f5f9' },
  verifiedTitle: { fontSize: 10, fontWeight: '900', color: '#1e293b' },
  verifiedDesc: { fontSize: 8, color: '#64748b', fontWeight: '500', marginTop: 2, flexWrap: 'wrap' },
  postBtn: { flex: 1, backgroundColor: '#bc36ad', borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 12 },
  postBtnText: { color: 'white', fontSize: 13, fontWeight: '900', marginRight: 6 },
  postBtnArrow: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  footerBottomLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10, gap: 6 },
  footerLinkText: { fontSize: 10, color: '#64748b', fontWeight: '600' },
  footerLinkDot: { fontSize: 10, color: '#cbd5e1' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  modalItem: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#f8fafc', flexDirection: 'row', justifyContent: 'space-between' },
  modalItemText: { fontSize: 16, color: '#334155', fontWeight: '600' },

  stateSelectionContainer: { paddingVertical: 10 },
  stateHelpText: { fontSize: 14, color: '#64748b', fontWeight: '600', marginBottom: 16 },
  stateCardsColumn: { flexDirection: 'column', gap: 14 },
  stateWideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  stateWideIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  stateWideTextContent: { flex: 1 },
  stateWideTitle: { fontSize: 16, fontWeight: '900', color: '#1e293b', marginBottom: 4 },
  stateWideSub: { fontSize: 12, color: '#64748b', fontWeight: '600' },

  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  featureText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
});
