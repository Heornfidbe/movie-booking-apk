import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Linking,
    Image,
    Platform,
    KeyboardAvoidingView,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { uploadToCloudinary } from '../../services/cloudinary';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { useAuthStore } from '../../store/authStore';
import { bookSeats } from '../../services/shows';
import { createBooking } from '../../services/bookings';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';

const cardSchema = yup.object({
    cardNumber: yup
        .string()
        .matches(/^\d{16}$/, 'Enter 16-digit card number')
        .required('Card number is required'),
    expiry: yup
        .string()
        .matches(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use MM/YY format')
        .required('Expiry is required'),
    cvv: yup
        .string()
        .matches(/^\d{3}$/, 'Enter 3-digit CVV')
        .required('CVV is required'),
    name: yup.string().min(2, 'Enter cardholder name').required('Name is required'),
});

const upiSchema = yup.object({
    upiId: yup
        .string()
        .matches(/^[\w.-]+@[\w]+$/, 'Enter valid UPI ID (e.g. name@upi)')
        .required('UPI ID is required'),
});

export const PaymentScreen: React.FC<{ navigation: any; route: any }> = ({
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
        seats = [],
        totalAmount = 0,
        posterUrl,
    } = route?.params || {};

    if (!showId || !movieId || !theatreId || seats.length === 0) {
        return (
            <GradientBackground>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                    <Text style={styles.headerTitle}>Invalid Payment Session</Text>
                    <AppButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: 20 }} />
                </View>
            </GradientBackground>
        );
    }

    const { user } = useAuthStore();
    const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi'>('upi');
    const [processing, setProcessing] = useState(false);
    const [screenshotUri, setScreenshotUri] = useState<string | null>(null);

    const upiId = 'patildisha565@okicici';
    const upiUrl = `upi://pay?pa=${upiId}&pn=Disha&am=${totalAmount}&cu=INR`;

    const cardForm = useForm({
        resolver: yupResolver(cardSchema),
        defaultValues: { cardNumber: '', expiry: '', cvv: '', name: '' },
    });

    const upiForm = useForm({
        resolver: yupResolver(upiSchema),
        defaultValues: { upiId: upiId },
    });

    const pickScreenshot = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: 'images',
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled) {
            setScreenshotUri(result.assets[0].uri);
        }
    };

    const handleUpiPay = async () => {
        try {
            const supported = await Linking.canOpenURL(upiUrl);
            if (supported) {
                await Linking.openURL(upiUrl);
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'UPI Not Supported',
                    text2: 'Please use a UPI app like GPay or PhonePe',
                });
            }
        } catch (err) {
            console.error('UPI Link Error:', err);
        }
    };

    const processPayment = async () => {
        if (!user) return;
        setProcessing(true);

        try {
            // 1. Book seats atomically in Firestore
            await bookSeats(showId, seats);

            let uploadUrl = '';
            if (paymentMethod === 'upi') {
                if (!screenshotUri) {
                    throw new Error('Please upload a payment screenshot for verification');
                }
                const uploadResult = await uploadToCloudinary(screenshotUri);
                uploadUrl = uploadResult.secure_url;
            }

            // 2. Create booking record
            const bookingId = await createBooking({
                userId: user.uid,
                movieId,
                theatreId,
                showId,
                seats,
                totalAmount,
                bookingDate: new Date().toISOString(),
                bookingStatus: paymentMethod === 'upi' ? 'pending_approval' : 'confirmed',
                movieTitle,
                theatreName,
                showTime,
                showDate,
                posterUrl,
                screenshotUrl: uploadUrl || null,
            });

            // 3. Simulate payment processing delay
            await new Promise((r) => setTimeout(r, 1500));

            Toast.show({ type: 'success', text1: 'Booking Confirmed! 🎉' });
            navigation.replace('TicketConfirmation', { bookingId });
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: 'Booking Failed',
                text2: err.message || 'Seats may already be booked. Please try again.',
            });
        } finally {
            setProcessing(false);
        }
    };

    const handlePay = async () => {
        if (paymentMethod === 'card') {
            const valid = await cardForm.trigger();
            if (valid) processPayment();
        } else {
            const valid = await upiForm.trigger();
            if (valid) processPayment();
        }
    };

    return (
        <GradientBackground>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Payment</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={10}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Summary Card */}
                    <Animated.View entering={FadeInDown.delay(100)} style={styles.summaryCard}>
                        <Text style={styles.movieTitle}>{movieTitle}</Text>
                        <View style={styles.summaryRow}>
                            <Ionicons name="business-outline" size={16} color={Colors.textTertiary} />
                            <Text style={styles.summaryText}>{theatreName}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Ionicons name="calendar-outline" size={16} color={Colors.textTertiary} />
                            <Text style={styles.summaryText}>{showDate} • {showTime}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Ionicons name="grid-outline" size={16} color={Colors.textTertiary} />
                            <Text style={styles.summaryText}>Seats: {seats.join(', ')}</Text>
                        </View>
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalAmount}>₹{totalAmount}</Text>
                        </View>
                    </Animated.View>

                    {/* Payment Method Toggle */}
                    <Animated.View entering={FadeInDown.delay(200)} style={styles.methodToggle}>
                        <TouchableOpacity
                            style={[
                                styles.methodBtn,
                                paymentMethod === 'card' && styles.methodBtnActive,
                            ]}
                            onPress={() => setPaymentMethod('card')}
                        >
                            <Ionicons
                                name="card"
                                size={20}
                                color={paymentMethod === 'card' ? Colors.primary : Colors.textTertiary}
                            />
                            <Text
                                style={[
                                    styles.methodText,
                                    paymentMethod === 'card' && styles.methodTextActive,
                                ]}
                            >
                                Card
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.methodBtn,
                                paymentMethod === 'upi' && styles.methodBtnActive,
                            ]}
                            onPress={() => setPaymentMethod('upi')}
                        >
                            <Ionicons
                                name="phone-portrait"
                                size={20}
                                color={paymentMethod === 'upi' ? Colors.primary : Colors.textTertiary}
                            />
                            <Text
                                style={[
                                    styles.methodText,
                                    paymentMethod === 'upi' && styles.methodTextActive,
                                ]}
                            >
                                UPI
                            </Text>
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Payment Form */}
                    <Animated.View entering={FadeInDown.delay(300)} style={styles.formCard}>
                        {paymentMethod === 'card' ? (
                            <>
                                <Controller
                                    control={cardForm.control}
                                    name="name"
                                    render={({ field: { onChange, onBlur, value } }) => (
                                        <AppInput
                                            label="Cardholder Name"
                                            icon="person-outline"
                                            placeholder="John Doe"
                                            onChangeText={onChange}
                                            onBlur={onBlur}
                                            value={value}
                                            error={cardForm.formState.errors.name?.message}
                                        />
                                    )}
                                />
                                <Controller
                                    control={cardForm.control}
                                    name="cardNumber"
                                    render={({ field: { onChange, onBlur, value } }) => (
                                        <AppInput
                                            label="Card Number"
                                            icon="card-outline"
                                            placeholder="1234567890123456"
                                            keyboardType="number-pad"
                                            maxLength={16}
                                            onChangeText={onChange}
                                            onBlur={onBlur}
                                            value={value}
                                            error={cardForm.formState.errors.cardNumber?.message}
                                        />
                                    )}
                                />
                                <View style={styles.row}>
                                    <Controller
                                        control={cardForm.control}
                                        name="expiry"
                                        render={({ field: { onChange, onBlur, value } }) => (
                                            <AppInput
                                                label="Expiry"
                                                placeholder="MM/YY"
                                                maxLength={5}
                                                onChangeText={onChange}
                                                onBlur={onBlur}
                                                value={value}
                                                error={cardForm.formState.errors.expiry?.message}
                                                containerStyle={styles.halfInput}
                                            />
                                        )}
                                    />
                                    <Controller
                                        control={cardForm.control}
                                        name="cvv"
                                        render={({ field: { onChange, onBlur, value } }) => (
                                            <AppInput
                                                label="CVV"
                                                placeholder="123"
                                                keyboardType="number-pad"
                                                maxLength={3}
                                                secureTextEntry
                                                onChangeText={onChange}
                                                onBlur={onBlur}
                                                value={value}
                                                error={cardForm.formState.errors.cvv?.message}
                                                containerStyle={styles.halfInput}
                                            />
                                        )}
                                    />
                                </View>
                            </>
                        ) : (
                            <View style={styles.upiContainer}>
                                <Text style={styles.upiInstruction}>
                                    1. Pay using the button below or scan the QR code
                                </Text>

                                <AppButton
                                    title="Pay with UPI App"
                                    icon={<Ionicons name="flash-outline" size={20} color={Colors.primary} />}
                                    onPress={handleUpiPay}
                                    style={styles.upiAppBtn}
                                    variant="outline"
                                />

                                <View style={styles.qrContainer}>
                                    <Image
                                        source={require('../../../assets/qr.png')}
                                        style={styles.qrImage}
                                        resizeMode="contain"
                                    />
                                    <Text style={styles.upiIdText}>{upiId}</Text>
                                </View>

                                <Text style={[styles.upiInstruction, { marginTop: Spacing.xl }]}>
                                    2. Upload payment screenshot for verification
                                </Text>

                                <TouchableOpacity
                                    style={styles.screenshotPicker}
                                    onPress={pickScreenshot}
                                    activeOpacity={0.7}
                                >
                                    {screenshotUri ? (
                                        <View style={styles.screenshotPreviewContainer}>
                                            <Image source={{ uri: screenshotUri }} style={styles.screenshotPreview} />
                                            <View style={styles.changeOverlay}>
                                                <Ionicons name="camera" size={24} color="#FFF" />
                                                <Text style={styles.changeText}>Change Screenshot</Text>
                                            </View>
                                        </View>
                                    ) : (
                                        <View style={styles.placeholderContainer}>
                                            <Ionicons name="cloud-upload-outline" size={40} color={Colors.textTertiary} />
                                            <Text style={styles.placeholderText}>Tap to upload screenshot</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>

                                <Text style={styles.adminNote}>
                                    * Your booking will be confirmed after admin verification.
                                </Text>
                            </View>
                        )}
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Pay Button */}
            <View style={styles.bottomBar}>
                {processing ? (
                    <View style={styles.processingContainer}>
                        <ActivityIndicator color={Colors.primary} size="small" />
                        <Text style={styles.processingText}>Processing payment...</Text>
                    </View>
                ) : (
                    <AppButton
                        title={`Pay ₹${totalAmount}`}
                        onPress={handlePay}
                        size="lg"
                        style={{ flex: 1 }}
                    />
                )}
            </View>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    scrollContent: {
        padding: Spacing.xl,
        paddingBottom: 120,
    },
    summaryCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        marginBottom: Spacing.xl,
    },
    movieTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    summaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    summaryText: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        marginTop: Spacing.md,
        paddingTop: Spacing.md,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    totalAmount: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.primary,
    },
    methodToggle: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: 4,
        marginBottom: Spacing.xl,
    },
    methodBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.lg,
        gap: Spacing.sm,
    },
    methodBtnActive: {
        backgroundColor: '#FFF0F1',
    },
    methodText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textTertiary,
    },
    methodTextActive: {
        color: Colors.primary,
    },
    formCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    row: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    halfInput: {
        flex: 1,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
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
    processingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.md,
        paddingVertical: Spacing.md,
    },
    processingText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    upiContainer: {
        alignItems: 'center',
    },
    upiInstruction: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
        alignSelf: 'flex-start',
    },
    upiAppBtn: {
        width: '100%',
        marginBottom: Spacing.xl,
    },
    qrContainer: {
        padding: Spacing.lg,
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.xl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    qrImage: {
        width: 160,
        height: 160,
    },
    upiIdText: {
        marginTop: Spacing.sm,
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textTertiary,
    },
    screenshotPicker: {
        width: '100%',
        height: 200,
        borderRadius: BorderRadius.xl,
        borderWidth: 2,
        borderColor: Colors.border,
        borderStyle: 'dashed',
        backgroundColor: '#FAFAFA',
        overflow: 'hidden',
    },
    placeholderContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
    },
    placeholderText: {
        fontSize: 14,
        color: Colors.textTertiary,
        fontWeight: '500',
    },
    screenshotPreviewContainer: {
        flex: 1,
    },
    screenshotPreview: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    changeOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
    },
    changeText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    adminNote: {
        marginTop: Spacing.lg,
        fontSize: 12,
        color: Colors.primary,
        fontStyle: 'italic',
        textAlign: 'center',
    },
});
