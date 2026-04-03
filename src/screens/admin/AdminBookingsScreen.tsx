import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Image, Modal } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { EmptyState } from '../../components/EmptyState';
import { ListShimmer } from '../../components/ShimmerLoader';
import { AppButton } from '../../components/AppButton';
import { fetchAllBookings, approveBooking, rejectBooking } from '../../services/bookings';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Booking } from '../../types';

export const AdminBookingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const loadBookings = () => {
        setLoading(true);
        fetchAllBookings().then((data) => { setBookings(data); setLoading(false); }).catch(() => setLoading(false));
    };

    useEffect(() => {
        loadBookings();
    }, []);

    const handleApprove = async (bookingId: string) => {
        Alert.alert(
            'Approve Booking',
            'Are you sure you want to approve this payment?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Approve',
                    onPress: async () => {
                        try {
                            await approveBooking(bookingId);
                            Toast.show({ type: 'success', text1: 'Booking Approved' });
                            loadBookings();
                        } catch (err) {
                            Toast.show({ type: 'error', text1: 'Approval Failed' });
                        }
                    },
                },
            ]
        );
    };

    const handleReject = async (bookingId: string) => {
        Alert.alert(
            'Reject Booking',
            'Are you sure you want to reject this payment?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reject',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await rejectBooking(bookingId);
                            Toast.show({ type: 'success', text1: 'Booking Rejected' });
                            loadBookings();
                        } catch (err) {
                            Toast.show({ type: 'error', text1: 'Rejection Failed' });
                        }
                    },
                },
            ]
        );
    };

    return (
        <GradientBackground>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>All Bookings</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? <ListShimmer /> : (
                <FlatList
                    data={bookings}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={<EmptyState icon="receipt-outline" title="No Bookings" message="Bookings will appear here" />}
                    renderItem={({ item, index }) => {
                        const isCancelled = item.bookingStatus === 'cancelled';
                        const isPending = item.bookingStatus === 'pending_approval';
                        const isConfirmed = item.bookingStatus === 'confirmed';

                        return (
                            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
                                <View style={[styles.card, isCancelled && styles.cancelledCard]}>
                                    <View style={styles.cardTop}>
                                        <View style={[
                                            styles.badge,
                                            isConfirmed ? styles.confirmBadge : (isPending ? styles.pendingBadge : styles.cancelBadge)
                                        ]}>
                                            <Text style={[
                                                styles.badgeText,
                                                isConfirmed ? styles.confirmText : (isPending ? styles.pendingText : styles.cancelText)
                                            ]}>
                                                {isConfirmed ? 'Confirmed' : (isPending ? 'Pending Approval' : 'Cancelled')}
                                            </Text>
                                        </View>
                                        <Text style={styles.amount}>₹{item.totalAmount}</Text>
                                    </View>
                                    <Text style={styles.movieTitle}>{item.movieTitle || item.movieId}</Text>
                                    <Text style={styles.meta}>{item.theatreName || item.theatreId}</Text>
                                    <Text style={styles.meta}>{item.showDate} • {item.showTime} • Seats: {item.seats?.join(', ')}</Text>
                                    <View style={styles.footer}>
                                        <Text style={styles.userId}>User: {item.userId.slice(0, 8)}...</Text>
                                        {item.screenshotUrl && (
                                            <TouchableOpacity onPress={() => setSelectedImage(item.screenshotUrl as string)}>
                                                <Text style={styles.viewProof}>View Proof</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {isPending && (
                                        <View style={styles.actionRow}>
                                            <AppButton
                                                title="Reject"
                                                onPress={() => handleReject(item.id)}
                                                size="sm"
                                                variant="danger"
                                                style={styles.actionBtn}
                                            />
                                            <AppButton
                                                title="Approve"
                                                onPress={() => handleApprove(item.id)}
                                                size="sm"
                                                style={styles.actionBtn}
                                            />
                                        </View>
                                    )}
                                </View>
                            </Animated.View>
                        );
                    }}
                />
            )}

            <Modal visible={!!selectedImage} transparent animationType="fade">
                <View style={styles.modalBg}>
                    <TouchableOpacity style={styles.closeModal} onPress={() => setSelectedImage(null)}>
                        <Ionicons name="close" size={32} color="#FFF" />
                    </TouchableOpacity>
                    {selectedImage && (
                        <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
                    )}
                </View>
            </Modal>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
    list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.huge },
    card: { backgroundColor: '#FFF', borderRadius: BorderRadius.xl, padding: Spacing.lg, marginBottom: Spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
    cancelledCard: { opacity: 0.6 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
    badge: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: BorderRadius.full },
    confirmBadge: { backgroundColor: '#F0FFF4' },
    cancelBadge: { backgroundColor: '#FFF5F5' },
    badgeText: { fontSize: 10, fontWeight: '700' },
    confirmText: { color: Colors.success },
    cancelText: { color: Colors.error },
    amount: { fontSize: 16, fontWeight: '800', color: Colors.primary },
    movieTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
    meta: { fontSize: 12, color: Colors.textTertiary, marginTop: 2 },
    userId: { fontSize: 10, color: Colors.textTertiary },
    pendingBadge: { backgroundColor: '#FFFBEB' },
    pendingText: { color: '#B45309' },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: Spacing.sm,
    },
    viewProof: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        textDecorationLine: 'underline',
    },
    actionRow: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginTop: Spacing.md,
    },
    actionBtn: {
        flex: 1,
    },
    modalBg: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeModal: {
        position: 'absolute',
        top: 50,
        right: 20,
        zIndex: 10,
    },
    fullImage: {
        width: '90%',
        height: '80%',
    },
});
