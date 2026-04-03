import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    Image,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { EmptyState } from '../../components/EmptyState';
import { ListShimmer } from '../../components/ShimmerLoader';
import { useAuthStore } from '../../store/authStore';
import { subscribeToUserBookings, cancelBooking } from '../../services/bookings';
import { releaseSeats } from '../../services/shows';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Booking } from '../../types';

export const MyBookingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { user } = useAuthStore();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        const unsub = subscribeToUserBookings(user.uid, (data) => {
            setBookings(data);
            setLoading(false);
        });
        return unsub;
    }, [user]);

    const handleCancel = useCallback(async (booking: Booking) => {
        Alert.alert(
            'Cancel Booking',
            `Are you sure you want to cancel your booking for ${booking.movieTitle}?`,
            [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Yes, Cancel',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await cancelBooking(booking.id);
                            await releaseSeats(booking.showId, booking.seats);
                            Toast.show({ type: 'success', text1: 'Booking cancelled', text2: 'Seats released' });
                        } catch (err: any) {
                            Toast.show({ type: 'error', text1: 'Cancellation failed', text2: err.message });
                        }
                    },
                },
            ]
        );
    }, []);

    const renderBooking = useCallback(
        ({ item, index }: { item: Booking; index: number }) => {
            const isCancelled = item.bookingStatus === 'cancelled';
            const showDateTime = `${item.showDate} ${item.showTime}`;
            const isPast = new Date(showDateTime) < new Date();

            return (
                <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
                    <TouchableOpacity
                        style={[styles.bookingCard, isCancelled && styles.cancelledCard]}
                        activeOpacity={0.85}
                        onPress={() => !isCancelled && navigation.navigate('TicketConfirmation', { bookingId: item.id })}
                    >
                        <View style={styles.cardContent}>
                            {item.posterUrl ? (
                                <Image
                                    source={{ uri: item.posterUrl }}
                                    style={styles.poster}
                                    resizeMode="cover"
                                />
                            ) : (
                                <View style={[styles.poster, styles.posterPlaceholder]}>
                                    <Ionicons name="film" size={32} color={Colors.textTertiary} />
                                </View>
                            )}
                            <View style={styles.bookingInfo}>
                                <View style={styles.statusRow}>
                                    <View
                                        style={[
                                            styles.statusBadge,
                                            item.bookingStatus === 'confirmed' ? styles.confirmedBadge :
                                                item.bookingStatus === 'pending_approval' ? styles.pendingBadge : styles.cancelledBadge,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.statusText,
                                                item.bookingStatus === 'confirmed' ? styles.confirmedText :
                                                    item.bookingStatus === 'pending_approval' ? styles.pendingText : styles.cancelledText,
                                            ]}
                                        >
                                            {item.bookingStatus === 'confirmed' ? 'Confirmed' :
                                                item.bookingStatus === 'pending_approval' ? 'Pending' : 'Rejected'}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.movieTitle} numberOfLines={1}>{item.movieTitle}</Text>
                                <Text style={styles.theatreName} numberOfLines={1}>{item.theatreName}</Text>
                                <View style={styles.metaRow}>
                                    <Text style={styles.metaText}>{item.showDate} • {item.showTime}</Text>
                                </View>
                                <View style={styles.metaRow}>
                                    <Text style={styles.metaText}>Seats: {item.seats.join(', ')}</Text>
                                </View>
                                <View style={styles.footerRow}>
                                    <Text style={styles.amount}>₹{item.totalAmount}</Text>
                                    {!isCancelled && !isPast && (
                                        <TouchableOpacity
                                            onPress={() => handleCancel(item)}
                                            style={styles.cancelBtn}
                                        >
                                            <Text style={styles.cancelBtnText}>Cancel</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        </View>
                    </TouchableOpacity>
                </Animated.View>
            );
        },
        [handleCancel, navigation]
    );

    return (
        <GradientBackground>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>My Bookings</Text>
            </View>

            {loading ? (
                <ListShimmer />
            ) : (
                <FlatList
                    data={bookings}
                    renderItem={renderBooking}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <EmptyState
                            icon="ticket-outline"
                            title="No Bookings Yet"
                            message="Book your first movie ticket to see it here"
                        />
                    }
                />
            )}
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingTop: 50,
        paddingHorizontal: Spacing.xl,
        paddingBottom: Spacing.lg,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.textPrimary,
    },
    listContent: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.huge,
    },
    bookingCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        marginBottom: Spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        overflow: 'hidden',
    },
    cancelledCard: {
        opacity: 0.7,
    },
    cardContent: {
        flexDirection: 'row',
    },
    poster: {
        width: 100,
        height: 140,
        backgroundColor: Colors.borderLight,
    },
    posterPlaceholder: {
        backgroundColor: Colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bookingInfo: {
        flex: 1,
        padding: Spacing.md,
    },
    statusRow: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    statusBadge: {
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderRadius: BorderRadius.full,
    },
    confirmedBadge: {
        backgroundColor: '#F0FFF4',
    },
    cancelledBadge: {
        backgroundColor: '#FFF5F5',
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
    },
    confirmedText: {
        color: Colors.success,
    },
    cancelledText: {
        color: Colors.error,
    },
    pendingBadge: {
        backgroundColor: '#FFFBEB',
    },
    pendingText: {
        color: '#B45309',
    },
    movieTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    theatreName: {
        fontSize: 12,
        color: Colors.textTertiary,
        marginBottom: Spacing.xs,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    metaText: {
        fontSize: 11,
        color: Colors.textSecondary,
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: Spacing.sm,
    },
    amount: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.primary,
    },
    cancelBtn: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 4,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: Colors.error,
    },
    cancelBtnText: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.error,
    },
});
