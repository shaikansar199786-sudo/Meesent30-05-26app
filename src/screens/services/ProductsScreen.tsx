import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  StyleSheet,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ALL_PRODUCTS } from '../../data/products';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const PRIMARY_COLOR = '#bc36ad';

export default function ProductsScreen({ route, navigation }: any) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [activeTabId, setActiveTabId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    try {
      const catParam = route?.params?.category ? String(route.params.category) : '';
      const catParamLower = catParam ? catParam.toLowerCase() : '';
      if (catParamLower && catParamLower !== 'all') {
        const found = ALL_PRODUCTS.find(p => {
          const pId = p?.id ? String(p.id) : '';
          const pName = p?.name ? String(p.name) : '';
          const pNameLower = pName ? pName.toLowerCase() : '';
          return pId === catParam ||
            pNameLower === catParamLower ||
            (pNameLower && pNameLower.includes(catParamLower)) ||
            (catParamLower && catParamLower.includes(pNameLower));
        });
        if (found) {
          setActiveTabId(found.id);
        }
      }
    } catch (error) {
      console.error('Error in ProductsScreen useEffect:', error);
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
            placeholder={t('products.search_placeholder')}
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity>
            <Ionicons name="mic" size={22} color="#3b82f6" />
          </TouchableOpacity>
        </View>

        {/* Horizontal Tabs */}
        <View style={styles.tabsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {['all', ...ALL_PRODUCTS.map(p => p.id)].map((id) => {
              const product = ALL_PRODUCTS.find(p => p.id === id);
              const translatedTab = id === 'all' ? t('products.all_tab') : (product ? t(`product_categories.${product.id}`) : id);
              const isActive = activeTabId === id;
              
              return (
                <TouchableOpacity 
                  key={id} 
                  onPress={() => setActiveTabId(id)}
                  style={styles.tabItem}
                >
                  <View style={[styles.tabContent, isActive && styles.tabContentActive]}>
                    {id === 'all' ? (
                      <Ionicons name="grid" size={18} color={isActive ? PRIMARY_COLOR : "#64748b"} style={{ marginRight: 6 }} />
                    ) : (
                      <Image 
                        source={{ uri: `https://picsum.photos/seed/${id}/100/100` }} 
                        style={styles.tabIcon} 
                      />
                    )}
                    <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                      {translatedTab}
                    </Text>
                  </View>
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
        {/* Bulk Sourcing Banner */}
        <LinearGradient
          colors={['#1e293b', '#0f172a']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.eliteBanner}
        >
          <View style={styles.bannerContent}>
            <View style={styles.badgeWrap}>
              <Ionicons name="pricetag" size={12} color="#f59e0b" />
              <Text style={styles.badgeText}>{t('products.wholesale_deals')}</Text>
            </View>
            <Text style={styles.eliteTitle}>{t('products.global_sourcing')}</Text>
            <Text style={styles.eliteDesc}>{t('products.global_desc')}</Text>
          </View>
          <Ionicons name="cube" size={80} color="rgba(255,255,255,0.05)" style={styles.bannerBgIcon} />
        </LinearGradient>

        {ALL_PRODUCTS
          .filter(p => activeTabId === 'all' || p.id === activeTabId)
          .filter(product => {
            if (!searchQuery) return true;
            const query = searchQuery.toLowerCase();
            const productName = product.name.toLowerCase();
            const hasMatchingSub = product.subCategories.some(sub =>
              sub.toLowerCase().includes(query)
            );
            return productName.includes(query) || hasMatchingSub;
          })
          .map((product) => (
          <View key={product.id} style={styles.section}>
            <View style={styles.gridContainer}>
              <Text style={styles.sectionHeader}>{t(`product_categories.${product.id}`)}</Text>
              <View style={styles.pillGrid}>
                {product.subCategories.map((sub) => renderSubCategory(sub, product.name))}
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
    backgroundColor: 'white',
    marginHorizontal: 15,
    marginTop: 10,
    marginBottom: 15,
    height: 50,
    borderRadius: 8,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#1e293b',
  },
  tabsWrapper: {
    paddingBottom: 0,
  },
  tabsScroll: {
    paddingHorizontal: 15,
  },
  tabItem: {
    marginRight: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  tabContentActive: {
    backgroundColor: '#fdf4ff',
    borderColor: '#fae8ff',
  },
  tabIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
  },
  tabTextActive: {
    color: PRIMARY_COLOR,
  },
  contentPadding: {
    paddingHorizontal: 15,
    paddingTop: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 15,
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
