import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    Dimensions,
} from 'react-native';
import Animated, {
    FadeInDown,
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';

const { width } = Dimensions.get('window');
const SEATS_PER_ROW = 10;

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

interface SeatProps {
    seatId: string;
    status: 'available' | 'selected' | 'booked';
    onPress: () => void;
}

const Seat: React.FC<SeatProps> = React.memo(({ seatId, status, onPress }) => {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePress = () => {
        if (status === 'booked') return;
        scale.value = withSpring(1.3, { damping: 8, stiffness: 300 });
        setTimeout(() => {
            scale.value = withSpring(1, { damping: 10 });
        }, 150);
        onPress();
    };

    const seatColors = {
        available: Colors.seatAvailable,
        selected: Colors.seatSelected,
        booked: Colors.seatBooked,
    };

    return (
        <AnimatedTouchable
            onPress={handlePress}
            disabled={status === 'booked'}
            activeOpacity={0.7}
            style={[animatedStyle, status === 'booked' && { opacity: 0.3 }]}
        >
            <Animated.View
                style={[
                    styles.seat,
                    { backgroundColor: seatColors[status] },
                    status === 'selected' && styles.seatSelected,
                ]}
            >
                <Text
                    style={[
                        styles.seatText,
                        status === 'selected' && styles.seatTextSelected,
                        status === 'booked' && styles.seatTextBooked,
                    ]}
                >
                    {seatId}
                </Text>
            </Animated.View>
        </AnimatedTouchable>
    );
});

export const SeatSelectionScreen: React.FC<{ navigation: any; route: any }> = ({
    navigation,
    route,
}) => {
    const {
        showId,
        movieId,
        theatreId,
        movieTitle = 'Movie',
        theatreName = 'Theatre',
        showTime = '',
        showDate = '',
        price = 0,
        totalSeats = 0,
        bookedSeats = [],
        posterUrl,
    } = route?.params || {};

    const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

    if (!showId || !movieId || !theatreId) {
        return (
            <GradientBackground>
                <View style={[styles.loadingContainer, { backgroundColor: 'transparent' }]}>
                    <Text style={styles.headerTitle}>Invalid Session</Text>
                    <Text style={styles.headerSubtitle}>Please go back and select a show again.</Text>
                    <AppButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: 20 }} />
                </View>
            </GradientBackground>
        );
    }

    const rows = Math.ceil(totalSeats / SEATS_PER_ROW);

    const allSeats = useMemo(() => {
        const seats: string[] = [];
        for (let r = 0; r < rows; r++) {
            const rowLetter = String.fromCharCode(65 + r);
            for (let c = 1; c <= SEATS_PER_ROW; c++) {
                const seatNum = r * SEATS_PER_ROW + c;
                if (seatNum <= totalSeats) {
                    seats.push(`${rowLetter}${c}`);
                }
            }
        }
        return seats;
    }, [totalSeats, rows]);

    const toggleSeat = useCallback((seatId: string) => {
        setSelectedSeats((prev) =>
            prev.includes(seatId)
                ? prev.filter((s) => s !== seatId)
                : [...prev, seatId]
        );
    }, []);

    const totalAmount = selectedSeats.length * price;

    const handleProceed = () => {
        if (selectedSeats.length === 0) {
            Toast.show({ type: 'error', text1: 'Please select at least one seat' });
            return;
        }
        navigation.navigate('Payment', {
            showId,
            movieId,
            theatreId,
            movieTitle,
            theatreName,
            showTime,
            showDate,
            seats: selectedSeats,
            totalAmount,
            posterUrl,
        });
    };

    const renderSeatGrid = () => {
        const rowGroups: string[][] = [];
        for (let r = 0; r < rows; r++) {
            const rowLetter = String.fromCharCode(65 + r);
            const rowSeats: string[] = [];
            for (let c = 1; c <= SEATS_PER_ROW; c++) {
                const seatNum = r * SEATS_PER_ROW + c;
                if (seatNum <= totalSeats) {
                    rowSeats.push(`${rowLetter}${c}`);
                }
            }
            rowGroups.push(rowSeats);
        }

        return rowGroups.map((rowSeats, rowIndex) => (
            <View key={rowIndex} style={styles.seatRow}>
                <Text style={styles.rowLabel}>{String.fromCharCode(65 + rowIndex)}</Text>
                <View style={styles.seatsInRow}>
                    {rowSeats.map((seatId) => {
                        let status: 'available' | 'selected' | 'booked' = 'available';
                        if (bookedSeats.includes(seatId)) status = 'booked';
                        else if (selectedSeats.includes(seatId)) status = 'selected';
                        return (
                            <Seat
                                key={seatId}
                                seatId={seatId}
                                status={status}
                                onPress={() => toggleSeat(seatId)}
                            />
                        );
                    })}
                </View>
            </View>
        ));
    };

    return (
        <GradientBackground>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{movieTitle}</Text>
                    <Text style={styles.headerSubtitle}>
                        {theatreName} • {showDate} • {showTime}
                    </Text>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Screen indicator */}
                <Animated.View entering={FadeInDown.delay(100)} style={styles.screenContainer}>
                    <View style={styles.screenCurve} />
                    <Text style={styles.screenText}>SCREEN</Text>
                </Animated.View>

                {/* Seat Grid */}
                <Animated.View entering={FadeInDown.delay(200)} style={styles.seatGrid}>
                    {renderSeatGrid()}
                </Animated.View>

                {/* Legend */}
                <View style={styles.legend}>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: Colors.seatAvailable }]} />
                        <Text style={styles.legendText}>Available</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: Colors.seatSelected }]} />
                        <Text style={styles.legendText}>Selected</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: Colors.seatBooked }]} />
                        <Text style={styles.legendText}>Booked</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Bottom Bar */}
            <Animated.View entering={FadeInDown.delay(300)} style={styles.bottomBar}>
                <View style={styles.priceInfo}>
                    <Text style={styles.seatsText}>
                        {selectedSeats.length > 0
                            ? `${selectedSeats.length} Seat${selectedSeats.length > 1 ? 's' : ''}`
                            : 'No seats selected'}
                    </Text>
                    {selectedSeats.length > 0 && (
                        <Text style={styles.priceText}>₹{totalAmount}</Text>
                    )}
                </View>
                <AppButton
                    title="Proceed to Pay"
                    onPress={handleProceed}
                    disabled={selectedSeats.length === 0}
                    size="md"
                />
            </Animated.View>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 50,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
        gap: Spacing.sm,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerInfo: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    headerSubtitle: {
        fontSize: 12,
        color: Colors.textTertiary,
        marginTop: 2,
    },
    scrollContent: {
        paddingBottom: 120,
        alignItems: 'center',
    },
    screenContainer: {
        alignItems: 'center',
        marginBottom: Spacing.xxl,
        marginTop: Spacing.lg,
    },
    screenCurve: {
        width: width * 0.7,
        height: 6,
        backgroundColor: Colors.primary,
        borderRadius: 8,
        marginBottom: Spacing.sm,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 4,
    },
    screenText: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.textTertiary,
        letterSpacing: 3,
    },
    seatGrid: {
        paddingHorizontal: Spacing.md,
    },
    seatRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    rowLabel: {
        width: 20,
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textTertiary,
        textAlign: 'center',
    },
    seatsInRow: {
        flexDirection: 'row',
        gap: 4,
        justifyContent: 'center',
        flex: 1,
    },
    seat: {
        width: 28,
        height: 28,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    seatSelected: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    seatText: {
        fontSize: 8,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    seatTextSelected: {
        color: '#FFF',
    },
    seatTextBooked: {
        color: 'rgba(255,255,255,0.5)',
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: Spacing.xxl,
        marginTop: Spacing.xxl,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    legendDot: {
        width: 16,
        height: 16,
        borderRadius: 4,
    },
    legendText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFF',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
        paddingBottom: Spacing.xxl,
        borderTopLeftRadius: BorderRadius.xxl,
        borderTopRightRadius: BorderRadius.xxl,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 10,
    },
    priceInfo: {
        flex: 1,
    },
    seatsText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    priceText: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.textPrimary,
    },
});
