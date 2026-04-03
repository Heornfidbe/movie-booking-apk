import { create } from 'zustand';
import { User } from '../types';
import {
    registerUser,
    loginUser,
    logoutUser,
    resetPassword,
    getUserData,
    subscribeToAuthState,
} from '../services/auth';

interface AuthState {
    user: User | null;
    loading: boolean;
    error: string | null;
    initialized: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    forgotPassword: (email: string) => Promise<void>;
    clearError: () => void;
    initializeAuth: () => () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    loading: false,
    error: null,
    initialized: false,

    login: async (email, password) => {
        set({ loading: true, error: null });
        try {
            const user = await loginUser(email, password);
            set({ user, loading: false });
        } catch (err: any) {
            set({ error: err.message || 'Login failed', loading: false });
            throw err;
        }
    },

    register: async (name, email, password) => {
        set({ loading: true, error: null });
        try {
            const user = await registerUser(name, email, password);
            set({ user, loading: false });
        } catch (err: any) {
            set({ error: err.message || 'Registration failed', loading: false });
            throw err;
        }
    },

    logout: async () => {
        set({ loading: true });
        try {
            await logoutUser();
            set({ user: null, loading: false });
        } catch (err: any) {
            set({ error: err.message, loading: false });
        }
    },

    forgotPassword: async (email) => {
        set({ loading: true, error: null });
        try {
            await resetPassword(email);
            set({ loading: false });
        } catch (err: any) {
            set({ error: err.message, loading: false });
            throw err;
        }
    },

    clearError: () => set({ error: null }),

    initializeAuth: () => {
        const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    const userData = await getUserData(firebaseUser.uid);
                    set({ user: userData, initialized: true, loading: false });
                } catch {
                    set({ user: null, initialized: true, loading: false });
                }
            } else {
                set({ user: null, initialized: true, loading: false });
            }
        });
        return unsubscribe;
    },
}));
