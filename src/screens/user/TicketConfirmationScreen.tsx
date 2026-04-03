import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Share,
    ActivityIndicator,
    Dimensions,
    Image,
} from 'react-native';
import Animated, {
    FadeInDown,
    FadeInUp,
    BounceIn,
    ZoomIn,
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withDelay,
    withRepeat,
    withSequence,
    Easing,
    runOnJS,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Booking } from '../../types';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import QRCode from 'react-native-qrcode-svg';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CONFETTI_COUNT = 40;
const CONFETTI_COLORS = ['#E23744', '#FFB800', '#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6'];

// Confetti piece component
const ConfettiPiece: React.FC<{ index: number; isFromPayment: boolean }> = ({ index, isFromPayment }) => {
    const translateY = useSharedValue(-50);
    const translateX = useSharedValue(0);
    const rotate = useSharedValue(0);
    const opacity = useSharedValue(1);
    const scale = useSharedValue(0);

    const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
    const startX = Math.random() * SCREEN_WIDTH;
    const size = 6 + Math.random() * 8;
    const isCircle = Math.random() > 0.5;
    const delay = Math.random() * 800;

    useEffect(() => {
        if (!isFromPayment) return;

        scale.value = withDelay(delay, withTiming(1, { duration: 200 }));
        translateY.value = withDelay(
            delay,
            withTiming(SCREEN_HEIGHT + 100, {
                duration: 2500 + Math.random() * 1500,
                easing: Easing.out(Easing.quad),
            })
        );
        translateX.value = withDelay(
            delay,
            withRepeat(
                withSequence(
                    withTiming(-30 - Math.random() * 40, { duration: 500 + Math.random() * 500 }),
                    withTiming(30 + Math.random() * 40, { duration: 500 + Math.random() * 500 })
                ),
                -1,
                true
            )
        );
        rotate.value = withDelay(
            delay,
            withRepeat(withTiming(360, { duration: 1000 + Math.random() * 1000 }), -1)
        );
        opacity.value = withDelay(2500 + delay, withTiming(0, { duration: 800 }));
    }, [isFromPayment]);

    const animatedStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        left: startX,
        top: -20,
        width: size,
        height: isCircle ? size : size * 2.5,
        borderRadius: isCircle ? size / 2 : 2,
        backgroundColor: color,
        transform: [
            { translateY: translateY.value },
            { translateX: translateX.value },
            { rotate: `${rotate.value}deg` },
            { scale: scale.value },
        ],
        opacity: opacity.value,
    }));

    if (!isFromPayment) return null;

    return <Animated.View style={animatedStyle} />;
};

// Pulse ring around the success circle
const PulseRing: React.FC<{ delay: number; isFromPayment: boolean; isCancelled?: boolean }> = ({ delay: ringDelay, isFromPayment, isCancelled }) => {
    const scale = useSharedValue(0.8);
    const opacity = useSharedValue(0.6);

    useEffect(() => {
        if (!isFromPayment) return;
        scale.value = withDelay(
            ringDelay,
            withRepeat(
                withSequence(
                    withTiming(1.8, { duration: 1500, easing: Easing.out(Easing.ease) }),
                    withTiming(0.8, { duration: 0 })
                ),
                3
            )
        );
        opacity.value = withDelay(
            ringDelay,
            withRepeat(
                withSequence(
                    withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
                    withTiming(0.6, { duration: 0 })
                ),
                3
            )
        );
    }, [isFromPayment]);

    const animatedStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        borderColor: isCancelled ? Colors.error : Colors.success,
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }));

    if (!isFromPayment) return null;

    return <Animated.View style={animatedStyle} />;
};

export const TicketConfirmationScreen: React.FC<{ navigation: any; route: any }> = ({
    navigation,
    route,
}) => {
    const { bookingId } = route?.params || {};
    const [booking, setBooking] = useState<Booking | null>(null);
    const [loading, setLoading] = useState(true);

    // Guard for missing bookingId
    useEffect(() => {
        if (!bookingId) {
            setLoading(false);
        }
    }, [bookingId]);

    // Check if we came from payment (replace) vs. from MyBookings (navigate)
    const isFromPayment = navigation.getState()?.routes?.length <= 2;

    useEffect(() => {
        loadBooking();
    }, []);

    const loadBooking = async () => {
        try {
            const docRef = doc(db, 'bookings', bookingId);
            const snapshot = await getDoc(docRef);
            if (snapshot.exists()) {
                const data = snapshot.data();
                setBooking({
                    id: snapshot.id,
                    ...data,
                    bookingDate: data.bookingDate?.toDate?.()?.toISOString?.() || data.bookingDate || '',
                } as Booking);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleShare = async () => {
        if (!booking) return;
        try {
            await Share.share({
                message: `🎬 Movie Ticket Booked!\n\nMovie: ${booking.movieTitle}\nTheatre: ${booking.theatreName}\nDate: ${booking.showDate}\nTime: ${booking.showTime}\nSeats: ${booking.seats.join(', ')}\nTotal: ₹${booking.totalAmount}\nBooking ID: ${booking.id}\n\nBooked on BookIt 🎥`,
            });
        } catch {
            Toast.show({ type: 'error', text1: 'Unable to share' });
        }
    };

    if (loading) {
        return (
            <GradientBackground>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            </GradientBackground>
        );
    }

    if (!booking) {
        return (
            <GradientBackground>
                <View style={styles.loadingContainer}>
                    <Text style={styles.errorText}>Booking not found</Text>
                </View>
            </GradientBackground>
        );
    }

    const isPending = booking.bookingStatus === 'pending_approval';
    const isConfirmed = booking.bookingStatus === 'confirmed';
    const isCancelled = booking.bookingStatus === 'cancelled';

    const statusText = isPending
        ? 'Booking Pending Approval'
        : isCancelled ? 'Booking Rejected' : 'Booking Confirmed!';

    const statusSubtext = isPending
        ? 'Your booking will be confirmed after admin verification'
        : isCancelled ? 'Your payment proof was not accepted. Please contact support.' : 'Your tickets have been booked successfully';

    const statusColor = isCancelled ? Colors.error : (isPending ? '#B45309' : Colors.success);
    const statusIcon = isCancelled ? 'close' : (isPending ? 'time' : 'checkmark');

    return (
        <GradientBackground>
            {/* Confetti Layer */}
            <View style={styles.confettiLayer} pointerEvents="none">
                {Array.from({ length: CONFETTI_COUNT }).map((_, i) => (
                    <ConfettiPiece key={i} index={i} isFromPayment={isFromPayment} />
                ))}
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.successArea}>
                    <PulseRing delay={200} isFromPayment={isFromPayment} isCancelled={isCancelled} />
                    <PulseRing delay={600} isFromPayment={isFromPayment} isCancelled={isCancelled} />
                    <PulseRing delay={1000} isFromPayment={isFromPayment} isCancelled={isCancelled} />

                    {/* Success Icon */}
                    <Animated.View
                        entering={isFromPayment ? ZoomIn.delay(300).springify().damping(12) : undefined}
                        style={[styles.successCircle, { backgroundColor: statusColor, shadowColor: statusColor }]}
                    >
                        <Ionicons name={statusIcon as any} size={48} color="#FFF" />
                    </Animated.View>
                </View>

                {/* Emoji celebration */}
                {isFromPayment && (
                    <Animated.Text entering={FadeInUp.delay(500)} style={styles.celebrationEmoji}>
                        🎉🎬🍿
                    </Animated.Text>
                )}

                <Animated.Text
                    entering={isFromPayment ? FadeInUp.delay(600) : undefined}
                    style={styles.successTitle}
                >
                    {statusText}
                </Animated.Text>
                <Animated.Text
                    entering={isFromPayment ? FadeInUp.delay(700) : undefined}
                    style={styles.successSubtitle}
                >
                    {statusSubtext}
                </Animated.Text>

                {/* Ticket Card */}
                <Animated.View
                    entering={isFromPayment ? FadeInDown.delay(900).springify().damping(14) : undefined}
                    style={styles.ticketCard}
                >
                    {/* Ticket Top */}
                    <View style={styles.ticketTop}>
                        <View style={styles.ticketHeader}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.movieTitle}>{booking.movieTitle}</Text>
                                <View style={styles.detailRow}>
                                    <View style={styles.detailIconContainer}>
                                        <Ionicons name="business-outline" size={16} color={Colors.primary} />
                                    </View>
                                    <Text style={styles.detailText}>{booking.theatreName}</Text>
                                </View>
                            </View>
                            {booking.posterUrl && (
                                <Image
                                    source={{ uri: booking.posterUrl }}
                                    style={styles.ticketPoster}
                                    resizeMode="cover"
                                />
                            )}
                        </View>
                        <View style={styles.detailRow}>
                            <View style={styles.detailIconContainer}>
                                <Ionicons name="calendar-outline" size={16} color={Colors.primary} />
                            </View>
                            <Text style={styles.detailText}>{booking.showDate} • {booking.showTime}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <View style={styles.detailIconContainer}>
                                <Ionicons name="grid-outline" size={16} color={Colors.primary} />
                            </View>
                            <Text style={styles.detailText}>
                                Seats: {booking.seats.join(', ')} ({booking.seats.length} ticket{booking.seats.length > 1 ? 's' : ''})
                            </Text>
                        </View>
                    </View>

                    {/* Divider with holes */}
                    <View style={styles.divider}>
                        <View style={styles.dividerHoleLeft} />
                        <View style={styles.dashedLine} />
                        <View style={styles.dividerHoleRight} />
                    </View>

                    {/* Bottom Section */}
                    <View style={styles.ticketBottom}>
                        <Text style={styles.bookingIdLabel}>BOOKING ID</Text>
                        <Text style={styles.bookingId}>{booking.id.slice(0, 12).toUpperCase()}</Text>

                        {/* QR Code */}
                        <View style={styles.qrCodeContainer}>
                            <QRCode
                                value={booking.id}
                                size={120}
                                color={Colors.textPrimary}
                                backgroundColor="transparent"
                            />
                        </View>

                        <View style={[styles.amountBadge, isCancelled && { backgroundColor: '#FFF5F5' }, isPending && { backgroundColor: '#FFFBEB' }]}>
                            <Text style={[styles.amountText, isCancelled && { color: Colors.error }, isPending && { color: '#B45309' }]}>₹{booking.totalAmount}</Text>
                            <View style={[styles.paidBadge, { backgroundColor: statusColor }]}>
                                <Text style={styles.paidText}>
                                    {isPending ? 'PENDING' : isCancelled ? 'REJECTED' : 'PAID'}
                                </Text>
                            </View>
                        </View>
                    </View>
                </Animated.View>

                {/* Actions */}
                <Animated.View
                    entering={isFromPayment ? FadeInDown.delay(1100).springify() : undefined}
                    style={styles.actions}
                >
                    <AppButton
                        title="Share Ticket"
                        onPress={handleShare}
                        variant="outline"
                        icon={<Ionicons name="share-outline" size={18} color={Colors.primary} />}
                        style={styles.actionBtn}
                    />
                    <AppButton
                        title="Go to Home"
                        onPress={() => navigation.navigate('UserTabs')}
                        style={styles.actionBtn}
                    />
                </Animated.View>
            </ScrollView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorText: {
        fontSize: 16,
        color: Colors.textTertiary,
    },
    confettiLayer: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 10,
    },
    scrollContent: {
        flexGrow: 1,
        alignItems: 'center',
        paddingTop: 80,
        paddingBottom: Spacing.huge,
        paddingHorizontal: Spacing.xl,
    },
    successArea: {
        width: 80,
        height: 80,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: Spacing.lg,
    },
    successCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.success,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: Colors.success,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 8,
        zIndex: 1,
    },
    celebrationEmoji: {
        fontSize: 36,
        marginBottom: Spacing.md,
    },
    successTitle: {
        fontSize: 26,
        fontWeight: '900',
        color: Colors.textPrimary,
        marginBottom: 4,
        textAlign: 'center',
    },
    successSubtitle: {
        fontSize: 14,
        color: Colors.textTertiary,
        marginBottom: Spacing.xxxl,
        textAlign: 'center',
    },
    ticketCard: {
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.xxl,
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 20,
        elevation: 8,
        overflow: 'hidden',
    },
    ticketTop: {
        padding: Spacing.xl,
    },
    movieTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    ticketHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.lg,
        marginBottom: Spacing.lg,
    },
    ticketPoster: {
        width: 60,
        height: 80,
        borderRadius: BorderRadius.md,
    },
    detailIconContainer: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: '#FFF0F1',
        alignItems: 'center',
        justifyContent: 'center',
    },
    detailText: {
        fontSize: 13,
        color: Colors.textSecondary,
        flex: 1,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: -1,
    },
    dividerHoleLeft: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: Colors.background,
        marginLeft: -10,
    },
    dashedLine: {
        flex: 1,
        height: 1,
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    dividerHoleRight: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: Colors.background,
        marginRight: -10,
    },
    ticketBottom: {
        padding: Spacing.xl,
        alignItems: 'center',
    },
    qrCodeContainer: {
        marginTop: Spacing.lg,
        padding: Spacing.md,
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.borderLight,
    },
    bookingIdLabel: {
        fontSize: 10,
        color: Colors.textTertiary,
        letterSpacing: 2,
        fontWeight: '700',
    },
    bookingId: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.textPrimary,
        letterSpacing: 1.5,
        marginTop: 4,
    },
    amountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FFF4',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.full,
        gap: Spacing.sm,
        marginTop: Spacing.lg,
    },
    amountText: {
        fontSize: 20,
        fontWeight: '900',
        color: Colors.success,
    },
    paidBadge: {
        backgroundColor: Colors.success,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderRadius: BorderRadius.sm,
    },
    paidText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#FFF',
        letterSpacing: 1,
    },
    actions: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginTop: Spacing.xxl,
        width: '100%',
    },
    actionBtn: {
        flex: 1,
    },
});
