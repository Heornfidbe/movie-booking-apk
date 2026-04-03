import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, Auth, getAuth } from '@firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { Config } from '../constants/config';

const firebaseConfig = {
    apiKey: Config.firebase.apiKey,
    authDomain: Config.firebase.authDomain,
    projectId: Config.firebase.projectId,
    storageBucket: Config.firebase.storageBucket,
    messagingSenderId: Config.firebase.messagingSenderId,
    appId: Config.firebase.appId,
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
    if (!firebaseConfig.apiKey) {
        console.warn('Firebase API Key is missing. Check your .env file.');
    }
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

    // In React Native, Auth might already be initialized (e.g. during Fast Refresh)
    // We check if it exists first, then initialize if not.
    try {
        auth = getAuth(app);
    } catch (e) {
        // Validation check for native build resolution
        if (typeof getReactNativePersistence !== 'function') {
            throw new Error('getReactNativePersistence is not a function. Check Firebase resolution.');
        }

        auth = initializeAuth(app, {
            persistence: getReactNativePersistence(ReactNativeAsyncStorage)
        });
    }

    db = getFirestore(app);
} catch (error) {
    console.error('Firebase initialization failed:', error);
    // Provide fallback mock objects to prevent crashing other modules
    app = {} as FirebaseApp;
    auth = {
        onAuthStateChanged: (_: any, callback: (u: any) => void) => {
            callback(null);
            return () => { };
        },
    } as unknown as Auth;
    db = {} as Firestore;
}

export { app, auth, db };
