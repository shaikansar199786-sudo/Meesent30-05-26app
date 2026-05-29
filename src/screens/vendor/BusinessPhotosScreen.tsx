import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
  Modal,
  SafeAreaView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { auth, db } from '../../services/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = (width - 48) / 2; // Two columns grid with nice paddings

export default function BusinessPhotosScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    fetchBusinessImages();
  }, []);

  const fetchBusinessImages = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const docSnap = await getDoc(doc(db, 'vendors', userId));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setImages(data.images || []);
      }
    } catch (error) {
      console.error("Error fetching images:", error);
      Toast.show({
        type: 'error',
        text1: 'Fetch Error',
        text2: 'Could not load your business photos.'
      });
    } finally {
      setLoading(false);
    }
  };

  const uploadPhotos = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({
        type: 'error',
        text1: 'Permission Required',
        text2: 'Please allow access to your photos to upload media!'
      });
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled) {
        setUpdating(true);
        const newUris = result.assets.map(asset => asset.uri);
        const updatedImages = [...images, ...newUris];

        const userId = auth.currentUser?.uid;
        if (userId) {
          await updateDoc(doc(db, 'vendors', userId), {
            images: updatedImages
          });
          setImages(updatedImages);
          Toast.show({
            type: 'success',
            text1: 'Photos Uploaded',
            text2: `Successfully added ${newUris.length} photos!`
          });
        }
      }
    } catch (error) {
      console.error("Upload error:", error);
      Toast.show({
        type: 'error',
        text1: 'Upload Failed',
        text2: 'Something went wrong while uploading.'
      });
    } finally {
      setUpdating(false);
    }
  };

  const deletePhoto = async (indexToDelete: number) => {
    try {
      setUpdating(true);
      const updatedImages = images.filter((_, idx) => idx !== indexToDelete);

      const userId = auth.currentUser?.uid;
      if (userId) {
        await updateDoc(doc(db, 'vendors', userId), {
          images: updatedImages
        });
        setImages(updatedImages);
        Toast.show({
          type: 'success',
          text1: 'Photo Deleted',
          text2: 'Photo removed from your showcase.'
        });
      }
    } catch (error) {
      console.error("Delete error:", error);
      Toast.show({
        type: 'error',
        text1: 'Delete Failed',
        text2: 'Could not remove the photo.'
      });
    } finally {
      setUpdating(false);
    }
  };

  const reorderPhoto = async (index: number, direction: 'prev' | 'next') => {
    try {
      setUpdating(true);
      const updatedImages = [...images];
      const targetIndex = direction === 'prev' ? index - 1 : index + 1;
      
      // Swap positions
      const temp = updatedImages[index];
      updatedImages[index] = updatedImages[targetIndex];
      updatedImages[targetIndex] = temp;

      const userId = auth.currentUser?.uid;
      if (userId) {
        await updateDoc(doc(db, 'vendors', userId), {
          images: updatedImages
        });
        setImages(updatedImages);
        Toast.show({
          type: 'success',
          text1: 'Sequence Updated',
          text2: `Photo moved to position #${targetIndex + 1}`
        });
      }
    } catch (error) {
      console.error("Reorder error:", error);
      Toast.show({
        type: 'error',
        text1: 'Reorder Failed',
        text2: 'Could not update photo sequence.'
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#bc36ad" />
        <Text style={styles.loaderText}>Loading your gallery...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header section */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerSubtitle}>MANAGE SHOWCASE</Text>
          <Text style={styles.headerTitle}>Photos & Showcase</Text>
        </View>
        {updating && <ActivityIndicator size="small" color="#bc36ad" />}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ ...styles.scrollContent, paddingBottom: 60 + insets.bottom }}>
        
        {/* Dynamic Card Info */}
        <View style={styles.infoCard}>
          <LinearGradient colors={['#fdf4ff', '#fae8ff']} style={styles.infoGradient}>
            <Ionicons name="images" size={24} color="#bc36ad" />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>Arrange Photos Sequence ({images.length})</Text>
              <Text style={styles.infoDesc}>
                Tapping back/forward arrows on each image changes its sequence. The first image (★ Cover) is shown as the primary listing photo.
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Upload Button Card */}
        <TouchableOpacity style={styles.uploadBtnCard} onPress={uploadPhotos} activeOpacity={0.8}>
          <LinearGradient colors={['#bc36ad', '#8b5cf6']} style={styles.uploadGradient}>
            <View style={styles.uploadIconCircle}>
              <Ionicons name="cloud-upload" size={28} color="white" />
            </View>
            <Text style={styles.uploadBtnTitle}>Upload New Photos</Text>
            <Text style={styles.uploadBtnSubtitle}>Tap to select from device gallery</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Media Grid Section */}
        {images.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="image-outline" size={48} color="#cbd5e1" />
            </View>
            <Text style={styles.emptyTitle}>No Photos Yet</Text>
            <Text style={styles.emptyDesc}>
              Your showcase gallery is empty. Upload your first business photos today!
            </Text>
          </View>
        ) : (
          <View style={styles.mediaGrid}>
            {images.map((uri, index) => (
              <View key={index} style={styles.gridItem}>
                <TouchableOpacity onPress={() => setPreviewImage(uri)} activeOpacity={0.9} style={{ width: '100%', height: '100%' }}>
                  <Image source={{ uri }} style={styles.gridImage} />
                </TouchableOpacity>

                {/* Sequence Indicator Badge */}
                <View style={[styles.sequenceBadge, index === 0 && styles.coverBadge]}>
                  <Text style={styles.sequenceText}>
                    {index === 0 ? '★ Cover' : `#${index + 1}`}
                  </Text>
                </View>

                {/* Frosted Control Toolbar */}
                <View style={styles.cardToolbar}>
                  {index > 0 ? (
                    <TouchableOpacity
                      style={styles.toolbarBtn}
                      onPress={() => reorderPhoto(index, 'prev')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chevron-back" size={16} color="white" />
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.toolbarPlaceholder} />
                  )}

                  <TouchableOpacity
                    style={[styles.toolbarBtn, styles.deleteBtn]}
                    onPress={() => deletePhoto(index)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash" size={14} color="#fecaca" />
                  </TouchableOpacity>

                  {index < images.length - 1 ? (
                    <TouchableOpacity
                      style={styles.toolbarBtn}
                      onPress={() => reorderPhoto(index, 'next')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chevron-forward" size={16} color="white" />
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.toolbarPlaceholder} />
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>

      {/* Modern Immersive Fullscreen Preview Modal */}
      <Modal visible={!!previewImage} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity 
            style={styles.modalCloseBtn} 
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons name="close" size={32} color="white" />
          </TouchableOpacity>
          {previewImage && (
            <Image 
              source={{ uri: previewImage }} 
              style={styles.fullscreenImage} 
              resizeMode="contain" 
            />
          )}
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  loaderText: { marginTop: 12, fontSize: 14, color: '#64748b', fontWeight: 'bold' },
  
  header: {
    backgroundColor: 'white',
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: { flex: 1 },
  headerSubtitle: { fontSize: 10, fontWeight: '900', color: '#bc36ad', letterSpacing: 1 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  
  scrollContent: { padding: 16, paddingBottom: 60 },
  
  infoCard: { borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  infoGradient: { padding: 16, flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  infoTitle: { fontSize: 14, fontWeight: 'bold', color: '#86198f', marginBottom: 2 },
  infoDesc: { fontSize: 12, color: '#a21caf', lineHeight: 18 },
  
  uploadBtnCard: { borderRadius: 20, overflow: 'hidden', marginBottom: 24, elevation: 4, shadowColor: '#bc36ad', shadowOpacity: 0.15, shadowRadius: 10 },
  uploadGradient: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  uploadIconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  uploadBtnTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  uploadBtnSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 4 },
  
  emptyContainer: { alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: 'white', borderRadius: 20, borderStyle: 'dashed', borderWidth: 1.5, borderColor: '#cbd5e1' },
  emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: 'bold', color: '#334155', marginBottom: 6 },
  emptyDesc: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 20 },
  
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  gridItem: { width: COLUMN_WIDTH, height: COLUMN_WIDTH, borderRadius: 16, overflow: 'hidden', backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1', position: 'relative' },
  gridImage: { width: '100%', height: '100%' },
  
  sequenceBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    zIndex: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  coverBadge: {
    backgroundColor: '#d97706',
    borderColor: '#fbbf24',
  },
  sequenceText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  
  cardToolbar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    zIndex: 2,
  },
  toolbarBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  deleteBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
  },
  toolbarPlaceholder: {
    width: 28,
  },
  
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.95)', justifyContent: 'center', alignItems: 'center' },
  modalCloseBtn: { position: 'absolute', top: 50, right: 24, zIndex: 10 },
  fullscreenImage: { width: width, height: width * 1.3 },
});
