import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    signOut,
    onAuthStateChanged,
    User as FirebaseUser,
} from '@firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User } from '../types';

export const registerUser = async (
    name: string,
    email: string,
    password: string
): Promise<User> => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const { uid } = credential.user;

    const userData: User = {
        uid,
        name,
        email,
        role: email === 'disha@admin.com' ? 'admin' : 'user',
        createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'users', uid), {
        ...userData,
        createdAt: serverTimestamp(),
    });

    return userData;
};

export const loginUser = async (
    email: string,
    password: string
): Promise<User> => {
    // NOTE: The hardcoded bypass has been removed to support real Firebase Auth session.
    // Register 'disha@admin.com' to create a real admin account.

    const credential = await signInWithEmailAndPassword(auth, email, password);
    const userDoc = await getDoc(doc(db, 'users', credential.user.uid));

    if (!userDoc.exists()) {
        throw new Error('User document not found');
    }

    const data = userDoc.data();
    return {
        uid: credential.user.uid,
        name: data.name,
        email: data.email,
        role: data.role || 'user',
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || data.createdAt || '',
    };
};

export const resetPassword = async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email);
};

export const logoutUser = async (): Promise<void> => {
    await signOut(auth);
};

export const getUserData = async (uid: string): Promise<User | null> => {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (!userDoc.exists()) return null;

    const data = userDoc.data();
    return {
        uid,
        name: data.name,
        email: data.email,
        role: data.role || 'user',
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || data.createdAt || '',
    };
};

export const subscribeToAuthState = (
    callback: (user: FirebaseUser | null) => void
) => {
    return onAuthStateChanged(auth, callback);
};
