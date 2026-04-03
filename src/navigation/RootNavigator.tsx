import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

import { AuthStack } from './AuthStack';
import { UserStack } from './UserStack';
import { AdminStack } from './AdminStack';
import { useAuthStore } from '../store/authStore';
import { Colors } from '../constants/colors';

export const RootNavigator = () => {
    const { user, initialized, initializeAuth } = useAuthStore();
    const [unsubscribe, setUnsubscribe] = useState<(() => void) | null>(null);

    useEffect(() => {
        const unsub = initializeAuth();
        setUnsubscribe(() => unsub);
        return () => unsub();
    }, []);

    if (!initialized) {
        return (
            <View style={styles.loading}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer>
            {!user ? (
                <AuthStack />
            ) : user.role === 'admin' ? (
                <AdminStack />
            ) : (
                <UserStack />
            )}
        </NavigationContainer>
    );
};

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.background,
    },
});
