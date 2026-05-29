import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  Share,
  StatusBar,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { db, auth } from '../../services/firebase';
import { doc, updateDoc, increment, onSnapshot, collection, query, where, getDocs, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

const JobDetailScreen = () => {
  const { t } = useTranslation();
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { jobId } = route.params as { jobId: string };
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeTab, setActiveTab] = useState(t('job_detail.job_details_tab'));
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    if (!jobId) {
      setLoading(false);
      return;
    }

    const userId = auth.currentUser?.uid;

    // Set up real-time listener for job details
    const unsubscribe = onSnapshot(doc(db, 'jobs', jobId), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setJob({ id: doc.id, ...data });
      } else {
        console.warn("Job document does not exist");
      }
      setLoading(false);
    }, (error) => {
      console.error("Error listening to job details:", error);
      setLoading(false);
    });

    // Check if Saved
    let unsubscribeSaved = () => { };
    if (userId) {
      const qSaved = query(collection(db, 'saved_jobs'), where('userId', '==', userId), where('jobId', '==', jobId));
      unsubscribeSaved = onSnapshot(qSaved, (snapshot) => {
        setIsSaved(!snapshot.empty);
      });
    }

    // Check if Favorite
    let unsubscribeFav = () => { };
    if (userId) {
      const qFav = query(collection(db, 'favorite_jobs'), where('userId', '==', userId), where('jobId', '==', jobId));
      unsubscribeFav = onSnapshot(qFav, (snapshot) => {
        setIsFavorite(!snapshot.empty);
      });
    }

    // Increment View Count (one-time action)
    const updateViewCount = async () => {
      try {
        await updateDoc(doc(db, 'jobs', jobId), { viewCount: increment(1) });
      } catch (err) {
        console.warn("View count increment failed", err);
      }
    };
    updateViewCount();

    return () => {
      unsubscribe();
      unsubscribeSaved();
      unsubscribeFav();
    };
  }, [jobId]);

  const toggleSave = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    try {
      if (isSaved) {
        // Remove
        const q = query(collection(db, 'saved_jobs'), where('userId', '==', userId), where('jobId', '==', jobId));
        const snap = await getDocs(q);
        snap.forEach(async (d) => await deleteDoc(d.ref));
      } else {
        // Add
        await addDoc(collection(db, 'saved_jobs'), {
          userId,
          jobId,
          createdAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error("Toggle save error:", error);
    }
  };

  const toggleFavorite = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    try {
      if (isFavorite) {
        // Remove
        const q = query(collection(db, 'favorite_jobs'), where('userId', '==', userId), where('jobId', '==', jobId));
        const snap = await getDocs(q);
        snap.forEach(async (d) => await deleteDoc(d.ref));
      } else {
        // Add
        await addDoc(collection(db, 'favorite_jobs'), {
          userId,
          jobId,
          createdAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error("Toggle favorite error:", error);
    }
  };

  const handleApply = async () => {
    if (!job) return;

    const userId = auth.currentUser?.uid;
    if (userId) {
      // Track application
      const q = query(collection(db, 'job_applications'), where('userId', '==', userId), where('jobId', '==', jobId));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, 'job_applications'), {
          userId,
          jobId,
          company: job.company,
          title: job.title,
          createdAt: serverTimestamp()
        });
      }
    }

    await updateDoc(doc(db, 'jobs', jobId), { whatsappClicks: increment(1) });
    const phoneNumber = job.contactNumber || '';
    const message = `Hello, I'm interested in the "${job.title}" position at ${job.company}.`;
    const url = `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;
    try {
      if (phoneNumber) {
        const supported = await Linking.canOpenURL(url);
        if (supported) { await Linking.openURL(url); }
      } else if (job.applyLink) {
        await Linking.openURL(job.applyLink);
      }
    } catch (error) {
      console.error("Error opening link:", error);
    }

    // Navigate to applications screen
    navigation.goBack();
  };

  const handleCall = async () => {
    if (!job) return;

    const userId = auth.currentUser?.uid;
    if (userId) {
      // Track application
      const q = query(collection(db, 'job_applications'), where('userId', '==', userId), where('jobId', '==', jobId));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, 'job_applications'), {
          userId,
          jobId,
          company: job.company,
          title: job.title,
          createdAt: serverTimestamp()
        });
      }
    }

    await updateDoc(doc(db, 'jobs', jobId), { callClicks: increment(1) });
    const phoneNumber = job.contactNumber || '';
    try {
      if (phoneNumber) {
        const url = `tel:${phoneNumber}`;
        const supported = await Linking.canOpenURL(url);
        if (supported) { await Linking.openURL(url); }
      }
    } catch (error) {
      console.error("Error opening phone:", error);
    }

    // Navigate to applications screen
    navigation.goBack();
  };

  const onShare = async () => {
    if (!job) return;
    try {
      await Share.share({
        message: t('job_detail.share_message', { title: job.title, company: job.company }),
      });
    } catch (error) {
      console.error(error.message);
    }
  };

  if (loading) return (
    <View style={styles.loaderContainer}><ActivityIndicator size="large" color="#bc36ad" /></View>
  );

  if (!job) return (
    <View style={styles.errorContainer}><Text>Job not found</Text></View>
  );

  const renderBullets = (text: string) => {
    if (!text) return null;
    return text.split('\n').filter(l => l.trim()).map((line, i) => (
      <View key={i} style={styles.bulletRow}>
        <View style={styles.bulletDot} />
        <Text style={styles.bulletText}>{line.replace('•', '').trim()}</Text>
      </View>
    ));
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={28} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerBtn} onPress={toggleFavorite}>
            <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={22} color={isFavorite ? "#ef4444" : "#1e293b"} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={toggleSave}>
            <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={22} color={isSaved ? "#bc36ad" : "#1e293b"} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={onShare}>
            <Ionicons name="share-social-outline" size={22} color="#1e293b" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}>
        {/* Company Header Info */}
        <View style={styles.topSection}>
          <View style={styles.logoWrapper}>
            <View style={styles.logoContainer}>
              {job.imageUrl ? (
                <Image 
                  source={{ uri: job.imageUrl }} 
                  style={styles.logoImage}
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageLoaded(true)}
                  resizeMode="cover"
                />
              ) : (
                <MaterialCommunityIcons name="alpha-t-box" size={50} color="#bc36ad" />
              )}
            </View>
          </View>

          <View style={styles.verifiedRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.verifiedBadgeMini}>
                <Ionicons name="checkmark-sharp" size={10} color="#10b981" />
                <Text style={styles.verifiedTextMini}>{t('job_detail.verified')}</Text>
              </View>
              {job.isUrgentHiring && (
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                  <Ionicons name="flash" size={10} color="#d97706" />
                  <Text style={{ color: '#d97706', fontSize: 11, fontWeight: '700', marginLeft: 4 }}>Urgent Hiring</Text>
                </View>
              )}
            </View>
          </View>

          <Text style={styles.jobTitleMain}>{job.title || "Junior Software Developer"}</Text>

          <View style={styles.companyNameRow}>
            <Text style={styles.companyNameMain}>{job.company || "Tech Solutions Pvt. Ltd."}</Text>
            <MaterialCommunityIcons name="check-decagram" size={18} color="#bc36ad" style={{ marginLeft: 4 }} />
          </View>

          <View style={styles.ratingRow}>
            <Ionicons name="star" size={16} color="#f59e0b" />
            <Text style={styles.ratingValue}>{job.companyRating || "4.5"}</Text>
            <Text style={styles.reviewCount}>({(job.reviewsCount || 128)} {t('job_detail.reviews')})</Text>
          </View>
        </View>

        {/* Info Icons Row */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="location-outline" size={18} color="#64748b" />
            <Text style={styles.infoText}>{job.location || "Bangalore"}</Text>
          </View>
          {job.address && (
            <View style={styles.infoItem}>
              <Ionicons name="map-outline" size={18} color="#64748b" />
              <Text style={styles.infoText}>{job.address}</Text>
            </View>
          )}
          <View style={styles.infoItem}>
            <Ionicons name="briefcase-outline" size={18} color="#64748b" />
            <Text style={styles.infoText}>{job.type || "Full Time"}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={18} color="#64748b" />
            <Text style={styles.infoText}>{job.experience || "1-3 Years"}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="wallet-outline" size={18} color="#64748b" />
            <Text style={styles.infoText}>{job.salary || "₹3 - 6 LPA"}</Text>
          </View>
        </View>

        {/* Match Banner */}
        <View style={styles.matchBanner}>
          <LinearGradient colors={['#faf5ff', '#faf5ff']} style={styles.matchGradient}>
            <View style={styles.matchIconBg}>
              <MaterialCommunityIcons name="star-four-points" size={18} color="#bc36ad" />
            </View>
            <View style={styles.matchTextContainer}>
              <Text style={styles.matchTitle}>{t('job_detail.top_match')}</Text>
              <Text style={styles.matchSub}>{t('job_detail.match_sub')}</Text>
            </View>
            <View style={styles.matchBadge}>
              <Text style={styles.matchBadgeText}>95%</Text>
            </View>
          </LinearGradient>
        </View>

        <Text style={styles.engagementText}>
          {t('job_detail.posted')} {job.createdAt ? `2 ${t('job_detail.days_ago')}` : t('job_detail.recently')}  •  {((job.viewCount || 0) + 1248).toLocaleString()} {t('job_detail.applicants')}
        </Text>

        {/* Tabs */}
        <View style={styles.tabBar}>
          {[t('job_detail.job_details_tab')].map((tab) => (
            <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={styles.tabItem}>
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
              {activeTab === tab && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          ))}
        </View>

        {/* Job Content */}
        <View style={styles.contentSection}>
          {job.jdImageUrl ? (
            <View style={styles.jdImageWrapper}>
              <Image
                source={{ uri: job.jdImageUrl }}
                style={styles.jdImageFull}
                resizeMode="contain"
                onLoad={() => {}}
                onError={() => {}}
              />
            </View>
          ) : (
            <>
              <Text style={styles.contentTitle}>{t('job_detail.job_overview')}</Text>
              <Text style={styles.contentText}>
                {job.description || "We are looking for a motivated and skilled Junior Software Developer to join our dynamic team. You will be working on exciting projects and building innovative solutions."}
              </Text>

              <Text style={[styles.contentTitle, { marginTop: 24 }]}>{t('job_detail.key_responsibilities')}</Text>
              {renderBullets(job.responsibilities || "Develop and maintain web applications\nWrite clean, efficient and scalable code\nCollaborate with cross-functional teams\nDebug and fix issues\nParticipate in code reviews")}

              <Text style={[styles.contentTitle, { marginTop: 24 }]}>{t('job_detail.requirements')}</Text>
              {renderBullets(job.requirements || "Bachelor's degree in Computer Science or related field\n1-3 years of experience in software development\nProficiency in JavaScript, React, Node.js\nGood understanding of HTML, CSS, and databases\nStrong problem-solving skills")}
            </>
          )}

          {/* Grid Details */}
          <View style={styles.gridContainer}>
            <View style={styles.gridItem}>
              <View style={styles.gridIcon}>
                <MaterialCommunityIcons name="briefcase-variant-outline" size={20} color="#bc36ad" />
              </View>
              <View>
                <Text style={styles.gridLabel}>{t('job_detail.job_type')}</Text>
                <Text style={styles.gridValue}>{job.type || "Full Time"}</Text>
              </View>
            </View>
            <View style={styles.gridItem}>
              <View style={styles.gridIcon}>
                <Ionicons name="location-outline" size={20} color="#bc36ad" />
              </View>
              <View>
                <Text style={styles.gridLabel}>{t('job_detail.location')}</Text>
                <Text style={styles.gridValue}>{job.location || "Bangalore, Karnataka"}</Text>
              </View>
            </View>
            {job.address && (
              <View style={styles.gridItem}>
                <View style={styles.gridIcon}>
                  <Ionicons name="map-outline" size={20} color="#bc36ad" />
                </View>
                <View>
                  <Text style={styles.gridLabel}>Address</Text>
                  <Text style={styles.gridValue}>{job.address}</Text>
                </View>
              </View>
            )}
            <View style={styles.gridItem}>
              <View style={styles.gridIcon}>
                <MaterialCommunityIcons name="account-group-outline" size={20} color="#bc36ad" />
              </View>
              <View>
                <Text style={styles.gridLabel}>{t('job_detail.experience')}</Text>
                <Text style={styles.gridValue}>{job.experience || "1-3 Years"}</Text>
              </View>
            </View>
            <View style={styles.gridItem}>
              <View style={styles.gridIcon}>
                <Ionicons name="calendar-outline" size={20} color="#bc36ad" />
              </View>
              <View>
                <Text style={styles.gridLabel}>{t('job_detail.date_posted')}</Text>
                <Text style={styles.gridValue}>May 20, 2025</Text>
              </View>
            </View>
            <View style={styles.gridItem}>
              <View style={styles.gridIcon}>
                <Ionicons name="wallet-outline" size={20} color="#bc36ad" />
              </View>
              <View>
                <Text style={styles.gridLabel}>{t('job_detail.salary')}</Text>
                <Text style={styles.gridValue}>{job.salary || "₹3 - 6 LPA"}</Text>
              </View>
            </View>
            <View style={styles.gridItem}>
              <View style={styles.gridIcon}>
                <Ionicons name="time-outline" size={20} color="#bc36ad" />
              </View>
              <View>
                <Text style={styles.gridLabel}>{t('job_detail.last_date')}</Text>
                <Text style={styles.gridValue}>June 20, 2025</Text>
              </View>
            </View>
          </View>

          {/* Bottom Company Card */}
          <View style={styles.bottomCompanyCard}>
            <View style={styles.bottomLogoContainer}>
              <MaterialCommunityIcons name="alpha-t-box" size={40} color="#bc36ad" />
            </View>
            <View style={styles.bottomCompanyInfo}>
              <View style={styles.titleRow}>
                <Text style={styles.bottomCompanyName}>{job.company || "Tech Solutions Pvt. Ltd."}</Text>
                <MaterialCommunityIcons name="check-decagram" size={14} color="#bc36ad" style={{ marginLeft: 4 }} />
              </View>
              <Text style={styles.bottomCompanyStats}>IT Services & Consulting  •  201-500 Employees</Text>
              <View style={styles.bottomRatingRow}>
                <Ionicons name="star" size={12} color="#f59e0b" />
                <Text style={styles.bottomRatingText}>{job.companyRating || "4.5"}</Text>
                <Text style={styles.bottomReviewCount}>(128 reviews)</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.viewCompanyBtn}>
              <Text style={styles.viewCompanyText}>{t('job_detail.view_company')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <TouchableOpacity style={styles.contactBtn} onPress={handleCall}>
          <LinearGradient colors={['#10b981', '#059669']} style={styles.contactGradient}>
            <Ionicons name="call-outline" size={20} color="#fff" />
            <Text style={styles.contactBtnText}>Call HR</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.contactBtn} onPress={handleApply}>
          <LinearGradient colors={['#25D366', '#128C7E']} style={styles.contactGradient}>
            <FontAwesome5 name="whatsapp" size={20} color="#fff" />
            <Text style={styles.contactBtnText}>WhatsApp</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  headerBtn: { marginLeft: 20 },
  topSection: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 10 },
  logoWrapper: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoContainer: { width: 60, height: 60, justifyContent: 'center', alignItems: 'center' },
  logoImage: { width: '100%', height: '100%', borderRadius: 12 },
  verifiedRow: { marginBottom: 8 },
  verifiedBadgeMini: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  verifiedTextMini: { color: '#10b981', fontSize: 11, fontWeight: '700', marginLeft: 4 },
  jobTitleMain: { fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: 'center' },
  companyNameRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  companyNameMain: { fontSize: 16, fontWeight: '600', color: '#475569' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  ratingValue: { fontSize: 14, fontWeight: '800', color: '#1e293b', marginLeft: 4 },
  reviewCount: { fontSize: 14, color: '#64748b', marginLeft: 4 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 24,
    flexWrap: 'wrap',
  },
  infoItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  infoText: { fontSize: 13, fontWeight: '600', color: '#475569', marginLeft: 6 },
  matchBanner: { paddingHorizontal: 20, marginTop: 24 },
  matchGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#f3e8ff',
  },
  matchIconBg: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
  },
  matchTextContainer: { flex: 1, marginLeft: 12 },
  matchTitle: { fontSize: 14, fontWeight: '800', color: '#bc36ad' },
  matchSub: { fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 14 },
  matchBadge: {
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    elevation: 2,
  },
  matchBadgeText: { color: '#bc36ad', fontWeight: '800', fontSize: 13 },
  engagementText: { fontSize: 13, color: '#94a3b8', textAlign: 'left', marginLeft: 20, marginTop: 16, fontWeight: '500' },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginTop: 24,
    paddingHorizontal: 10,
  },
  tabItem: { paddingHorizontal: 15, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '700', color: '#94a3b8' },
  tabTextActive: { color: '#bc36ad' },
  tabIndicator: { position: 'absolute', bottom: 0, width: '100%', height: 3, backgroundColor: '#bc36ad', borderRadius: 2 },
  contentSection: { padding: 20 },
  contentTitle: { fontSize: 16, fontWeight: '800', color: '#1e293b', marginBottom: 12 },
  contentText: { fontSize: 14, lineHeight: 22, color: '#475569', fontWeight: '500' },
  bulletRow: { flexDirection: 'row', marginBottom: 10, paddingLeft: 4 },
  bulletDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#bc36ad', marginTop: 9, marginRight: 10 },
  bulletText: { flex: 1, fontSize: 14, lineHeight: 22, color: '#475569', fontWeight: '500' },
  jdImageWrapper: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
    marginTop: 10,
  },
  jdImageFull: {
    width: '100%',
    height: 500, // Large height for long JD images
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 32,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 24,
  },
  gridItem: { width: '50%', flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  gridIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f5f3ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  gridLabel: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  gridValue: { fontSize: 13, fontWeight: '700', color: '#1e293b', marginTop: 2 },
  bottomCompanyCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomLogoContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bottomCompanyInfo: { flex: 1 },
  bottomCompanyName: { fontSize: 14, fontWeight: '800', color: '#1e293b' },
  bottomCompanyStats: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  bottomRatingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  bottomRatingText: { fontSize: 12, fontWeight: '800', color: '#1e293b', marginLeft: 4 },
  bottomReviewCount: { fontSize: 11, color: '#94a3b8', marginLeft: 4 },
  viewCompanyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bc36ad',
  },
  viewCompanyText: { fontSize: 12, fontWeight: '800', color: '#bc36ad' },
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  contactBtn: { flex: 0.5, height: 52, borderRadius: 16, overflow: 'hidden' },
  contactGradient: { width: '100%', height: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  contactBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },
});

export default JobDetailScreen;
