import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  StyleSheet,
  FlatList,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { ALL_CATEGORIES } from '../../data/categories';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');
const PRIMARY_COLOR = '#8eabeb';

export default function ServicesScreen({ route, navigation }: any) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [activeTabId, setActiveTabId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    try {
      const catParam = route?.params?.category ? String(route.params.category) : '';
      const catParamLower = catParam ? catParam.toLowerCase() : '';
      if (catParamLower) {
        const found = ALL_CATEGORIES.find(c => {
          const cId = c?.id ? String(c.id) : '';
          const cName = c?.name ? String(c.name) : '';
          const cNameLower = cName ? cName.toLowerCase() : '';
          return cId === catParam ||
            cNameLower === catParamLower ||
            (cNameLower && cNameLower.includes(catParamLower)) ||
            (catParamLower && catParamLower.includes(cNameLower)) ||
            (catParamLower && catParamLower.includes('repair') && cId === 'repairs_services') ||
            (catParamLower && catParamLower.includes('doctor') && cId === 'doctors') ||
            (catParamLower && catParamLower.includes('beauty') && cId === 'beauty') ||
            (catParamLower && catParamLower.includes('rent') && cId === 'rent_hire') ||
            (catParamLower && catParamLower.includes('transport') && cId === 'automobile') ||
            (catParamLower && catParamLower.includes('pg') && cId === 'real_estate') ||
            (catParamLower && catParamLower.includes('hostel') && cId === 'real_estate') ||
            (catParamLower && catParamLower.includes('daily') && cId === 'daily_needs') ||
            (catParamLower && catParamLower.includes('education') && cId === 'training_institutes') ||
            (catParamLower && catParamLower.includes('food') && cId === 'food') ||
            (catParamLower && catParamLower.includes('cake') && cId === 'cake_shops') ||
            (catParamLower && catParamLower.includes('cater') && cId === 'caterers') ||
            (catParamLower && catParamLower.includes('contractor') && cId === 'contractors');
        });
        if (found) {
          setActiveTabId(found.id);
        }
      }
    } catch (error) {
      console.error('Error in ServicesScreen useEffect:', error);
    }
  }, [route?.params?.category]);



  const getSubKey = (sub: string) => {
    try {
      const safeSub = sub ? String(sub) : '';
      return safeSub.toLowerCase()
        .replace(/ & /g, '_')
        .replace(/ \/ /g, '_')
        .replace(/ /g, '_')
        .replace(/-/g, '_')
        .replace(/[^a-z0-9_]/g, '');
    } catch (error) {
      console.error('Error in getSubKey:', error);
      return 'unknown';
    }
  };

  const renderSubCategory = (sub: string, categoryName: string) => {
    try {
      const subKey = getSubKey(sub);
      const translatedSub = t(`subcategories.${subKey}`);
      const displaySub = translatedSub === `subcategories.${subKey}` ? sub : translatedSub;

      return (
        <TouchableOpacity
          key={sub}
          style={styles.pill}
          onPress={() => navigation.navigate('BusinessList', {
            category: categoryName,
            subCategory: sub
          })}
        >
          <Text style={styles.pillText} numberOfLines={2}>{displaySub}</Text>
        </TouchableOpacity>
      );
    } catch (error) {
      console.error('Error in renderSubCategory:', error);
      return (
        <TouchableOpacity
          key={sub}
          style={styles.pill}
          onPress={() => navigation.navigate('BusinessList', {
            category: categoryName,
            subCategory: sub
          })}
        >
          <Text style={styles.pillText} numberOfLines={2}>{sub}</Text>
        </TouchableOpacity>
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.topContainer}>
        {/* Top Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#94a3b8" />
          <TextInput
            placeholder={t('services.search_placeholder')}
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity>
            <Ionicons name="mic" size={22} color="#3b82f6" />
          </TouchableOpacity>
        </View>

        {/* Horizontal Tabs with Icons */}
        <View style={styles.tabsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {['all', ...ALL_CATEGORIES.map(c => c.id)].map((id) => {
              const cat = ALL_CATEGORIES.find(c => c.id === id);
              const translatedTab = id === 'all' ? t('services.all_tab') : (cat ? t(`categories.${cat.id}`) : id);
              const isActive = activeTabId === id;

              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setActiveTabId(id)}
                  style={styles.tabItem}
                >
                  <View style={[styles.tabContent, isActive && styles.tabContentActive]}>
                    {cat && <Image source={{ uri: cat.icon8 }} style={styles.tabIcon} />}
                    <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                      {translatedTab}
                    </Text>
                  </View>
                  {isActive && <View style={styles.tabIndicator} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...styles.contentPadding, paddingBottom: 20 + insets.bottom }}
      >
        {/* Elite Directory Banner */}
        <LinearGradient
          colors={[PRIMARY_COLOR, '#8eabeb']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.eliteBanner}
        >
          <View style={styles.bannerContent}>
            <View style={styles.badgeWrap}>
              <Ionicons name="star" size={12} color="#f59e0b" />
              <Text style={styles.badgeText}>{t('services.verified_providers')}</Text>
            </View>
            <Text style={styles.eliteTitle}>{t('services.elite_directory')}</Text>
            <Text style={styles.eliteDesc}>{t('services.elite_desc')}</Text>
          </View>
          <Ionicons name="business" size={80} color="rgba(255,255,255,0.1)" style={styles.bannerBgIcon} />
        </LinearGradient>

        {ALL_CATEGORIES
          .filter(c => activeTabId === 'all' || c.id === activeTabId)
          .filter(category => {
            if (!searchQuery) return true;
            const query = searchQuery.toLowerCase();
            const categoryName = category.name.toLowerCase();
            const hasMatchingSub = category.subCategories.some(sub =>
              sub.toLowerCase().includes(query)
            );
            return categoryName.includes(query) || hasMatchingSub;
          })
          .map((category) => (
          <View key={category.id} style={styles.section}>
            <View style={styles.gridContainer}>
              <View style={styles.sectionHeaderRow}>
                <Image source={{ uri: category.icon8 }} style={styles.sectionIcon} />
                <Text style={styles.sectionHeader}>{t(`categories.${category.id}`)}</Text>
              </View>
              <View style={styles.pillGrid}>
                {category.subCategories.map((sub) => renderSubCategory(sub, category.name))}
              </View>
            </View>
          </View>
        ))}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  topContainer: {
    backgroundColor: '#dfe9ff',
    paddingBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    marginHorizontal: 15,
    marginTop: 10,
    marginBottom: 15,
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
    color: '#1e293b',
    fontWeight: '500',
  },
  tabsWrapper: {
    paddingBottom: 0,
  },
  tabsScroll: {
    paddingHorizontal: 15,
  },
  tabItem: {
    marginRight: 15,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
  },
  tabContentActive: {
    backgroundColor: '#fdf4ff',
  },
  tabIcon: {
    width: 20,
    height: 20,
    marginRight: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#64748b',
  },
  tabTextActive: {
    color: PRIMARY_COLOR,
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: 3,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 1.5,
  },
  contentPadding: {
    paddingHorizontal: 15,
    paddingTop: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionIcon: {
    width: 28,
    height: 28,
    marginRight: 10,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1e293b',
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    width: (width - 65) / 2,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  gridContainer: {
    padding: 5,
  },

  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  eliteBanner: {
    padding: 24,
    borderRadius: 24,
    marginBottom: 30,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerContent: {
    flex: 1,
    zIndex: 1,
  },
  badgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  badgeText: {
    color: '#fbbf24',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  eliteTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: 'white',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  eliteDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 20,
  },
  bannerBgIcon: {
    position: 'absolute',
    right: -15,
    bottom: -15,
    transform: [{ rotate: '-15deg' }],
  },
});
