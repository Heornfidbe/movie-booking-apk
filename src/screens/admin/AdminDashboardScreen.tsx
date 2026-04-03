import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    Alert,
    ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { useAuthStore } from '../../store/authStore';
import { fetchMovies } from '../../services/movies';
import { fetchTheatres } from '../../services/theatres';
import { fetchAllBookings } from '../../services/bookings';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';

interface StatCard {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
    color: string;
    bgColor: string;
}

export const AdminDashboardScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { user, logout } = useAuthStore();
    const [stats, setStats] = useState<StatCard[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const loadStats = async () => {
        try {
            const [movies, theatres, bookings] = await Promise.all([
                fetchMovies(),
                fetchTheatres(),
                fetchAllBookings(),
            ]);

            const confirmedBookings = bookings.filter((b) => b.bookingStatus === 'confirmed');
            const revenue = confirmedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

            setStats([
                {
                    icon: 'film',
                    label: 'Movies',
                    value: String(movies.length),
                    color: '#7C3AED',
                    bgColor: '#F5F3FF',
                },
                {
                    icon: 'business',
                    label: 'Theatres',
                    value: String(theatres.length),
                    color: '#0891B2',
                    bgColor: '#ECFEFF',
                },
                {
                    icon: 'ticket',
                    label: 'Bookings',
                    value: String(bookings.length),
                    color: Colors.primary,
                    bgColor: '#FFF1F2',
                },
                {
                    icon: 'cash',
                    label: 'Revenue',
                    value: `₹${revenue.toLocaleString()}`,
                    color: '#059669',
                    bgColor: '#ECFDF5',
                },
            ]);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        loadStats();
    }, []);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadStats();
        setRefreshing(false);
    };

    const menuItems = [
        { icon: 'film-outline' as const, label: 'Manage Movies', screen: 'ManageMovies', color: '#7C3AED' },
        { icon: 'business-outline' as const, label: 'Manage Theatres', screen: 'ManageTheatres', color: '#0891B2' },
        { icon: 'time-outline' as const, label: 'Manage Shows', screen: 'ManageShows', color: '#D97706' },
        { icon: 'receipt-outline' as const, label: 'All Bookings', screen: 'AdminBookings', color: Colors.primary },
    ];

    return (
        <GradientBackground>
            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* Header */}
                <LinearGradient
                    colors={[Colors.headerGradientStart, Colors.headerGradientEnd] as [string, string]}
                    style={styles.header}
                >
                    <View style={styles.headerRow}>
                        <View>
                            <Text style={styles.greeting}>Admin Panel</Text>
                            <Text style={styles.adminName}>{user?.name}</Text>
                        </View>
                        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
                            <Ionicons name="log-out-outline" size={22} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                </LinearGradient>

                {/* Stats Grid */}
                <View style={styles.statsGrid}>
                    {stats.map((stat, index) => (
                        <Animated.View
                            key={stat.label}
                            entering={FadeInDown.delay(index * 100).springify()}
                            style={styles.statCard}
                        >
                            <View style={[styles.statIcon, { backgroundColor: stat.bgColor }]}>
                                <Ionicons name={stat.icon} size={24} color={stat.color} />
                            </View>
                            <Text style={styles.statValue}>{stat.value}</Text>
                            <Text style={styles.statLabel}>{stat.label}</Text>
                        </Animated.View>
                    ))}
                </View>

                {/* Menu */}
                <View style={styles.menuSection}>
                    <Text style={styles.menuTitle}>Quick Actions</Text>
                    {menuItems.map((item, index) => (
                        <Animated.View
                            key={item.label}
                            entering={FadeInDown.delay(400 + index * 80).springify()}
                        >
                            <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => navigation.navigate(item.screen)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.menuIcon, { backgroundColor: `${item.color}15` }]}>
                                    <Ionicons name={item.icon} size={22} color={item.color} />
                                </View>
                                <Text style={styles.menuLabel}>{item.label}</Text>
                                <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                            </TouchableOpacity>
                        </Animated.View>
                    ))}
                </View>
            </ScrollView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingTop: 50,
        paddingBottom: Spacing.xxl,
        paddingHorizontal: Spacing.xl,
        borderBottomLeftRadius: BorderRadius.xxl,
        borderBottomRightRadius: BorderRadius.xxl,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    greeting: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
    },
    adminName: {
        fontSize: 22,
        fontWeight: '800',
        color: '#FFF',
        marginTop: 2,
    },
    logoutBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: Spacing.lg,
        gap: Spacing.md,
        marginTop: -Spacing.lg,
    },
    statCard: {
        width: '47%',
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    statIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: Spacing.md,
    },
    statValue: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.textPrimary,
    },
    statLabel: {
        fontSize: 13,
        color: Colors.textTertiary,
        marginTop: 2,
    },
    menuSection: {
        paddingHorizontal: Spacing.xl,
        marginTop: Spacing.xxl,
        paddingBottom: Spacing.huge,
    },
    menuTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.lg,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    menuIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
    },
    menuLabel: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
});
