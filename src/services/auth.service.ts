import { 
  getAuth, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  ConfirmationResult,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

class AuthService {
  private auth = getAuth();
  private confirmationResult: any = null;

  // Store and retrieve confirmation result (to avoid non-serializable navigation params)
  setConfirmationResult(result: any) {
    this.confirmationResult = result;
  }

  getConfirmationResult() {
    return this.confirmationResult;
  }

  // Send OTP (Bypassed OTP/Captcha entirely using dummy email/password Auth)
  async sendOTP(phoneNumber: string, recaptchaVerifier: any): Promise<any> {
    try {
      // Simulate network latency for authentic feel
      await new Promise(resolve => setTimeout(resolve, 800));
      return {
        phoneNumber,
        confirm: async (otp: string) => {
          return { user: this.auth.currentUser };
        }
      };
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      throw new Error(error.message || 'Failed to send OTP');
    }
  }

  // Verify OTP
  async verifyOTP(confirmation: any, otp: string) {
    try {
      const phoneNumber = confirmation.phoneNumber; // e.g. "+919876543210"
      // Clean phone number: remove any non-digit chars
      const cleanedPhone = phoneNumber.replace(/[^0-9]/g, '');
      const dummyEmail = `phone_${cleanedPhone}@messent.com`;
      const dummyPassword = `messent_pass_${cleanedPhone}`;

      let user;
      try {
        // Try signing in
        const credential = await signInWithEmailAndPassword(this.auth, dummyEmail, dummyPassword);
        user = credential.user;
      } catch (signInError: any) {
        // If user not found, or invalid credential, create new user
        if (
          signInError.code === 'auth/user-not-found' || 
          signInError.code === 'auth/invalid-credential' || 
          signInError.code === 'auth/wrong-password'
        ) {
          try {
            const credential = await createUserWithEmailAndPassword(this.auth, dummyEmail, dummyPassword);
            user = credential.user;
          } catch (createError: any) {
            // If creation failed because user already exists
            if (createError.code === 'auth/email-already-in-use') {
              const credential = await signInWithEmailAndPassword(this.auth, dummyEmail, dummyPassword);
              user = credential.user;
            } else {
              throw createError;
            }
          }
        } else {
          throw signInError;
        }
      }

      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));

      if (!userDoc.exists()) {
        // Create new user document
        await setDoc(doc(db, 'users', user.uid), {
          userId: user.uid,
          phoneNumber: phoneNumber,
          registrationDate: serverTimestamp(),
          lastLogin: serverTimestamp(),
          userType: 'regular',
          isActive: true,
          isSuspended: false,
          subscriptionPlan: {
            planId: 'free',
            status: 'active',
            startDate: serverTimestamp(),
          },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return { user, isNewUser: true };
      } else {
        // Update last login
        await updateDoc(doc(db, 'users', user.uid), {
          lastLogin: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return { user, isNewUser: false };
      }
    } catch (error: any) {
      console.error('Error verifying OTP:', error);
      throw new Error(error.message || 'Invalid OTP');
    }
  }

  // Sign out
  async signOut() {
    try {
      await this.auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  }

  // Get current user
  getCurrentUser() {
    return this.auth.currentUser;
  }

  // Listen to auth state changes
  onAuthStateChanged(callback: (user: any) => void) {
    return this.auth.onAuthStateChanged(callback);
  }
}

export default new AuthService();
