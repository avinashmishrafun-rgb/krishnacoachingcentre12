import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  createUserWithEmailAndPassword,
  db,
  firebaseSignOut,
  googleProvider,
  handleFirestoreError,
  OperationType,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from '../lib/firebase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signInWithEmail: (email: string, password: string) => Promise<UserProfile | null>;
  registerStudentEmail: (
    name: string,
    email: string,
    mobile: string,
    password: string
  ) => Promise<UserProfile | null>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserProfile(firebaseUser: User, extraMobile?: string, extraName?: string): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const email = (firebaseUser.email || `${uid}@kcc.local`).toLowerCase();
  const isBootAdmin =
    firebaseUser.emailVerified === true && email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  let hasAdminDoc = false;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    hasAdminDoc = adminSnap.exists();
  } catch {
    hasAdminDoc = false;
  }

  const resolvedIsAdmin = isBootAdmin || hasAdminDoc;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return {
        ...data,
        uid,
        role: resolvedIsAdmin ? 'admin' : data.role,
      };
    }

    const newProfile: UserProfile = {
      uid,
      email,
      displayName: (extraName || firebaseUser.displayName || email.split('@')[0] || 'Student').slice(0, 120),
      mobile: (extraMobile || '').slice(0, 20),
      role: resolvedIsAdmin ? 'admin' : 'student',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newProfile);
    return {
      ...newProfile,
      role: resolvedIsAdmin ? 'admin' : 'student',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        try {
          const synced = await syncUserProfile(fbUser);
          setProfile(synced);
        } catch (err) {
          console.error('Failed to sync profile:', err);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const synced = await syncUserProfile(auth.currentUser);
    setProfile(synced);
  };

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const synced = await syncUserProfile(cred.user);
    setProfile(synced);
    return synced;
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const synced = await syncUserProfile(cred.user);
    setProfile(synced);
    return synced;
  };

  const registerStudentEmail = async (
    name: string,
    email: string,
    mobile: string,
    password: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    const synced = await syncUserProfile(cred.user, mobile.trim(), name.trim());
    setProfile(synced);
    return synced;
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
  };

  const isAdmin = Boolean(
    user &&
      ((user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) ||
        profile?.role === 'admin')
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        isAdmin,
        signInWithGoogle,
        signInWithEmail,
        registerStudentEmail,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
