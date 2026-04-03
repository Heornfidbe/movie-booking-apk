import { StyleSheet } from 'react-native';
import { Colors } from './colors';

export const Typography = StyleSheet.create({
    h1: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.textPrimary,
        letterSpacing: -0.5,
    },
    h2: {
        fontSize: 22,
        fontWeight: '700',
        color: Colors.textPrimary,
        letterSpacing: -0.3,
    },
    h3: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    subtitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    body: {
        fontSize: 14,
        fontWeight: '400',
        color: Colors.textSecondary,
        lineHeight: 20,
    },
    bodyBold: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    caption: {
        fontSize: 12,
        fontWeight: '400',
        color: Colors.textTertiary,
    },
    captionBold: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    button: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textOnPrimary,
        letterSpacing: 0.5,
    },
    small: {
        fontSize: 10,
        fontWeight: '500',
        color: Colors.textTertiary,
    },
});
