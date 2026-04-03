import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../constants/colors';

interface GradientBackgroundProps {
    children: React.ReactNode;
    style?: ViewStyle;
    colors?: string[];
}

export const GradientBackground: React.FC<GradientBackgroundProps> = ({
    children,
    style,
    colors,
}) => {
    return (
        <LinearGradient
            colors={(colors || [Colors.gradientStart, Colors.gradientMiddle, Colors.gradientEnd]) as [string, string, ...string[]]}
            style={[styles.container, style]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.5, y: 1 }}
        >
            {children}
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
