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
    name: yup.string().min(2, 'Min 2 characters').required('Name is required'),
    email: yup.string().email('Invalid email').required('Email is required'),
    password: yup.string().min(6, 'Min 6 characters').required('Password is required'),
    confirmPassword: yup
        .string()
        .oneOf([yup.ref('password')], 'Passwords must match')
        .required('Confirm your password'),
});

type FormData = yup.InferType<typeof schema>;

export const RegisterScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { register: registerUser, loading } = useAuthStore();

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(schema),
        defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    });

    const onSubmit = async (data: FormData) => {
        try {
            await registerUser(data.name, data.email, data.password);
            Toast.show({ type: 'success', text1: 'Account created! 🎉', text2: 'Welcome to BookIt' });
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: 'Registration Failed',
                text2: err.message || 'Something went wrong',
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
                    <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.header}>
                        <View style={styles.logoContainer}>
                            <Ionicons name="person-add" size={36} color={Colors.primary} />
                        </View>
                        <Text style={styles.title}>Create Account</Text>
                        <Text style={styles.subtitle}>Join BookIt and start booking tickets</Text>
                    </Animated.View>

                    <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
                        <Controller
                            control={control}
                            name="name"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput
                                    label="Full Name"
                                    icon="person-outline"
                                    placeholder="John Doe"
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    value={value}
                                    error={errors.name?.message}
                                />
                            )}
                        />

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
                                    placeholder="Min 6 characters"
                                    secureTextEntry
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    value={value}
                                    error={errors.password?.message}
                                />
                            )}
                        />

                        <Controller
                            control={control}
                            name="confirmPassword"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput
                                    label="Confirm Password"
                                    icon="shield-checkmark-outline"
                                    placeholder="Re-enter password"
                                    secureTextEntry
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    value={value}
                                    error={errors.confirmPassword?.message}
                                />
                            )}
                        />

                        <AppButton
                            title="Create Account"
                            onPress={handleSubmit(onSubmit)}
                            loading={loading}
                            size="lg"
                            style={styles.submitBtn}
                        />

                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            style={styles.loginRow}
                        >
                            <Text style={styles.loginText}>Already have an account? </Text>
                            <Text style={styles.loginLink}>Sign In</Text>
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
        paddingVertical: Spacing.xxxl,
    },
    header: {
        alignItems: 'center',
        marginBottom: Spacing.xxl,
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
    title: {
        fontSize: 28,
        fontWeight: '900',
        color: Colors.textPrimary,
        letterSpacing: -0.5,
    },
    subtitle: {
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
    submitBtn: {
        width: '100%',
        marginTop: Spacing.sm,
    },
    loginRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: Spacing.xl,
    },
    loginText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    loginLink: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
});
