import React, { useCallback } from 'react';
import {
    TouchableOpacity,
    Text,
    StyleSheet,
    ViewStyle,
    TextStyle,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';
import { Colors } from '../constants/colors';
import { BorderRadius, Spacing } from '../constants/spacing';
import { Typography } from '../constants/typography';

interface AppButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'outline' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
    icon?: React.ReactNode;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const AppButton: React.FC<AppButtonProps> = React.memo(({
    title,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    style,
    textStyle,
    icon,
}) => {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = useCallback(() => {
        scale.value = withSpring(0.95, { damping: 15 });
    }, []);

    const handlePressOut = useCallback(() => {
        scale.value = withSpring(1, { damping: 15 });
    }, []);

    const sizeStyles = {
        sm: styles.buttonSm,
        md: styles.buttonMd,
        lg: styles.buttonLg,
    };

    const textSizeStyles = {
        sm: styles.textSm,
        md: styles.textMd,
        lg: styles.textLg,
    };

    if (variant === 'primary') {
        return (
            <AnimatedTouchable
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={disabled || loading}
                activeOpacity={0.9}
                style={[animatedStyle, style]}
            >
                <LinearGradient
                    colors={disabled ? ['#D1D5DB', '#9CA3AF'] : [Colors.primary, Colors.primaryDark] as [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.button, sizeStyles[size], styles.primaryButton]}
                >
                    {loading ? (
                        <ActivityIndicator color="#FFF" size="small" />
                    ) : (
                        <>
                            {icon}
                            <Text style={[Typography.button, textSizeStyles[size], textStyle]}>
                                {title}
                            </Text>
                        </>
                    )}
                </LinearGradient>
            </AnimatedTouchable>
        );
    }

    const variantStyles = {
        secondary: styles.secondaryButton,
        outline: styles.outlineButton,
        danger: styles.dangerButton,
    };

    const variantTextStyles = {
        secondary: styles.secondaryText,
        outline: styles.outlineText,
        danger: styles.dangerText,
    };

    return (
        <AnimatedTouchable
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading}
            activeOpacity={0.8}
            style={[animatedStyle]}
        >
            <Animated.View
                style={[
                    styles.button,
                    sizeStyles[size],
                    variantStyles[variant],
                    disabled && styles.disabledButton,
                    style,
                ]}
            >
                {loading ? (
                    <ActivityIndicator
                        color={variant === 'outline' ? Colors.primary : '#FFF'}
                        size="small"
                    />
                ) : (
                    <>
                        {icon}
                        <Text
                            style={[
                                Typography.button,
                                textSizeStyles[size],
                                variantTextStyles[variant],
                                textStyle,
                            ]}
                        >
                            {title}
                        </Text>
                    </>
                )}
            </Animated.View>
        </AnimatedTouchable>
    );
});

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
    },
    buttonSm: {
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        borderRadius: BorderRadius.md,
    },
    buttonMd: {
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.xl,
        borderRadius: BorderRadius.lg,
    },
    buttonLg: {
        paddingVertical: Spacing.lg,
        paddingHorizontal: Spacing.xxl,
        borderRadius: BorderRadius.xl,
    },
    primaryButton: {
        elevation: 4,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    secondaryButton: {
        backgroundColor: Colors.background,
    },
    outlineButton: {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: Colors.primary,
    },
    dangerButton: {
        backgroundColor: Colors.error,
    },
    disabledButton: {
        opacity: 0.5,
    },
    secondaryText: {
        color: Colors.textPrimary,
    },
    outlineText: {
        color: Colors.primary,
    },
    dangerText: {
        color: Colors.textOnPrimary,
    },
    textSm: {
        fontSize: 13,
    },
    textMd: {
        fontSize: 15,
    },
    textLg: {
        fontSize: 17,
    },
});
