import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    TouchableOpacity,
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
});

type FormData = yup.InferType<typeof schema>;

export const ForgotPasswordScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { forgotPassword, loading } = useAuthStore();

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(schema),
        defaultValues: { email: '' },
    });

    const onSubmit = async (data: FormData) => {
        try {
            await forgotPassword(data.email);
            Toast.show({
                type: 'success',
                text1: 'Reset Link Sent ✉️',
                text2: 'Check your email for password reset instructions',
            });
            navigation.goBack();
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: 'Failed',
                text2: err.message || 'Could not send reset email',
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
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>

                    <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.header}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="key-outline" size={40} color={Colors.primary} />
                        </View>
                        <Text style={styles.title}>Forgot Password?</Text>
                        <Text style={styles.subtitle}>
                            Enter your email and we'll send you a link to reset your password
                        </Text>
                    </Animated.View>

                    <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
                        <Controller
                            control={control}
                            name="email"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput
                                    label="Email Address"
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

                        <AppButton
                            title="Send Reset Link"
                            onPress={handleSubmit(onSubmit)}
                            loading={loading}
                            size="lg"
                            style={styles.submitBtn}
                        />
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
    backBtn: {
        position: 'absolute',
        top: Spacing.huge,
        left: 0,
        padding: Spacing.sm,
    },
    header: {
        alignItems: 'center',
        marginBottom: Spacing.xxxl,
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
        marginBottom: Spacing.lg,
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.textTertiary,
        textAlign: 'center',
        marginTop: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        lineHeight: 20,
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
    },
});
