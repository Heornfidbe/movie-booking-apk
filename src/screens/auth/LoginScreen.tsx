import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';

const schema = yup.object({
    email: yup.string().email('Invalid email').required('Email is required'),
    password: yup.string().min(6, 'Min 6 characters').required('Password is required'),
});

type FormData = yup.InferType<typeof schema>;

export const LoginScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { login, loading } = useAuthStore();
    const [showPassword, setShowPassword] = useState(false);

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(schema),
        defaultValues: { email: '', password: '' },
    });

    const onSubmit = async (data: FormData) => {
        try {
            await login(data.email, data.password);
            Toast.show({ type: 'success', text1: 'Welcome back! 🎬' });
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: 'Login Failed',
                text2: err.message || 'Please check your credentials',
            });
        }
    };

    return (
        <GradientBackground>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.flex}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Header */}
                    <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.header}>
                        <View style={styles.logoContainer}>
                            <Ionicons name="film" size={40} color={Colors.primary} />
                        </View>
                        <Text style={styles.appName}>BookIt</Text>
                        <Text style={styles.tagline}>Your Movie, Your Seat, Your Way</Text>
                    </Animated.View>

                    {/* Form Card */}
                    <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
                        <Text style={styles.cardTitle}>Sign In</Text>
                        <Text style={styles.cardSubtitle}>Welcome back! Sign in to continue</Text>

                        <Controller
                            control={control}
                            name="email"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput
                                    label="Email"
                                    icon="mail-outline"
                                    placeholder="your@email.com"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    value={value}
                                    error={errors.email?.message}
                                />
                            )}
                        />

                        <Controller
                            control={control}
                            name="password"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput
                                    label="Password"
                                    icon="lock-closed-outline"
                                    placeholder="Enter password"
                                    secureTextEntry={!showPassword}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    value={value}
                                    error={errors.password?.message}
                                />
                            )}
                        />

                        <TouchableOpacity
                            onPress={() => navigation.navigate('ForgotPassword')}
                            style={styles.forgotBtn}
                        >
                            <Text style={styles.forgotText}>Forgot Password?</Text>
                        </TouchableOpacity>

                        <AppButton
                            title="Sign In"
                            onPress={handleSubmit(onSubmit)}
                            loading={loading}
                            size="lg"
                            style={styles.submitBtn}
                        />

                        <View style={styles.divider}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>or</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Register')}
                            style={styles.registerRow}
                        >
                            <Text style={styles.registerText}>Don't have an account? </Text>
                            <Text style={styles.registerLink}>Sign Up</Text>
                        </TouchableOpacity>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    flex: { flex: 1 },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.huge,
    },
    header: {
        alignItems: 'center',
        marginBottom: Spacing.xxxl,
    },
    logoContainer: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#FFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
        marginBottom: Spacing.md,
    },
    appName: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: -1,
    },
    tagline: {
        fontSize: 14,
        color: Colors.textTertiary,
        marginTop: 4,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: BorderRadius.xxl,
        padding: Spacing.xxl,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
        elevation: 8,
    },
    cardTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: 4,
    },
    cardSubtitle: {
        fontSize: 14,
        color: Colors.textTertiary,
        marginBottom: Spacing.xxl,
    },
    forgotBtn: {
        alignSelf: 'flex-end',
        marginBottom: Spacing.lg,
        marginTop: -Spacing.sm,
    },
    forgotText: {
        fontSize: 13,
        color: Colors.primary,
        fontWeight: '600',
    },
    submitBtn: {
        width: '100%',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: Spacing.xl,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: Colors.border,
    },
    dividerText: {
        marginHorizontal: Spacing.md,
        fontSize: 13,
        color: Colors.textTertiary,
    },
    registerRow: {
        flexDirection: 'row',
        justifyContent: 'center',
    },
    registerText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    registerLink: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
});
