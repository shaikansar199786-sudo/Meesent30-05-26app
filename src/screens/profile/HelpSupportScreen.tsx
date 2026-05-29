import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../../services/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, setDoc, doc, getDoc } from 'firebase/firestore';

export default function HelpSupportScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef<ScrollView>(null);

  const currentUser = auth.currentUser;
  const userId = currentUser?.uid || 'anonymous';

  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    // Listen to messages for this specific user
    const messagesRef = collection(db, 'support_chats', userId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
      setLoading(false);
      // Auto-scroll to bottom
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    });

    // Fetch User Profile to pass role and phone to Admin
    const fetchProfile = async () => {
       if (userId !== 'anonymous') {
          const docSnap = await getDoc(doc(db, 'users', userId));
          if (docSnap.exists()) {
             setProfile(docSnap.data());
          }
       }
    };
    fetchProfile();

    return () => unsubscribe();
  }, [userId]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      // 1. Add message to subcollection
      const messagesRef = collection(db, 'support_chats', userId, 'messages');
      await addDoc(messagesRef, {
        text: textToSend,
        sender: 'user',
        createdAt: serverTimestamp()
      });

      // 2. Update metadata on the parent document for the admin panel inbox
      const chatDocRef = doc(db, 'support_chats', userId);
      
      // Determine if vendor
      const isVendor = profile?.hasActivePlan || profile?.userType === 'vendor' || profile?.businessName;
      
      await setDoc(chatDocRef, {
        userId: userId,
        userName: profile?.name || profile?.businessName || currentUser?.displayName || 'User',
        userEmail: profile?.email || currentUser?.email || 'N/A',
        userPhone: profile?.phoneNumber || currentUser?.phoneNumber || 'No phone provided',
        userType: isVendor ? 'vendor' : 'user',
        lastMessage: textToSend,
        lastUpdated: serverTimestamp(),
        unreadCountAdmin: 1
      }, { merge: true });

    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Live Support</Text>
            <View style={styles.onlineStatus}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>We typically reply in minutes</Text>
            </View>
          </View>
        </View>

        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={{ flex: 1 }}
        >
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={{ ...styles.scrollContent, paddingBottom: 40 + insets.bottom }}
            showsVerticalScrollIndicator={false}
          >
            {/* Greeting Message */}
            <View style={styles.messageBubbleAdmin}>
               <Text style={styles.messageTextAdmin}>
                  Hi there! 👋 Welcome to Meesnet Support. How can we help you today?
               </Text>
            </View>

            {loading ? (
              <ActivityIndicator size="small" color="#bc36ad" style={{ marginTop: 20 }} />
            ) : (
              messages.map((msg) => (
                <View 
                  key={msg.id} 
                  style={msg.sender === 'user' ? styles.messageWrapperUser : styles.messageWrapperAdmin}
                >
                  <View style={msg.sender === 'user' ? styles.messageBubbleUser : styles.messageBubbleAdmin}>
                    <Text style={msg.sender === 'user' ? styles.messageTextUser : styles.messageTextAdmin}>
                      {msg.text}
                    </Text>
                  </View>
                  <Text style={styles.timeText}>{formatTime(msg.createdAt)}</Text>
                </View>
              ))
            )}
          </ScrollView>

          {/* Input Area */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Type your message..."
              placeholderTextColor="#94a3b8"
              value={inputText}
              onChangeText={setInputText}
              multiline
            />
            <TouchableOpacity 
              style={[styles.sendBtn, !inputText.trim() && { opacity: 0.5 }]} 
              onPress={sendMessage}
              disabled={!inputText.trim()}
            >
              <Ionicons name="send" size={18} color="white" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15
  },
  headerTitleContainer: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  onlineStatus: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981', marginRight: 6 },
  onlineText: { fontSize: 11, color: '#64748b', fontWeight: '500' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  
  // Message Bubbles
  messageWrapperAdmin: { alignItems: 'flex-start', marginBottom: 16, maxWidth: '85%' },
  messageWrapperUser: { alignItems: 'flex-end', marginBottom: 16, maxWidth: '85%', alignSelf: 'flex-end' },
  
  messageBubbleAdmin: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderTopLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#f1f5f9'
  },
  messageTextAdmin: { color: '#334155', fontSize: 14, lineHeight: 20, fontWeight: '500' },
  
  messageBubbleUser: {
    backgroundColor: '#bc36ad',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderTopRightRadius: 4,
  },
  messageTextUser: { color: '#fff', fontSize: 14, lineHeight: 20, fontWeight: '500' },
  
  timeText: { fontSize: 10, color: '#94a3b8', marginTop: 4, fontWeight: '600', paddingHorizontal: 4 },

  // Input Area
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9'
  },
  textInput: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 14,
    maxHeight: 100,
    minHeight: 48,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#bc36ad',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  }
});
