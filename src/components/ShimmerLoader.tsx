import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
    interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../constants/colors';
import { BorderRadius, Spacing } from '../constants/spacing';

const { width } = Dimensions.get('window');

interface ShimmerLoaderProps {
    width?: number;
    height?: number;
    borderRadius?: number;
    style?: any;
}

export const ShimmerLoader: React.FC<ShimmerLoaderProps> = React.memo(({
    width: w = width - 32,
    height: h = 200,
    borderRadius = BorderRadius.xl,
    style,
}) => {
    const shimmerValue = useSharedValue(0);

    useEffect(() => {
        shimmerValue.value = withRepeat(
            withTiming(1, { duration: 1500, easing: Easing.linear }),
            -1,
            false
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            {
                translateX: interpolate(shimmerValue.value, [0, 1], [-w, w]),
            },
        ],
    }));

    return (
        <View
            style={[
                {
                    width: w,
                    height: h,
                    borderRadius,
                    backgroundColor: Colors.shimmerBase,
                    overflow: 'hidden',
                },
                style,
            ]}
        >
            <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
                <LinearGradient
                    colors={[Colors.shimmerBase, Colors.shimmerHighlight, Colors.shimmerBase] as [string, string, ...string[]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                />
            </Animated.View>
        </View>
    );
});

// Preset shimmer cards
export const MovieCardShimmer: React.FC = () => (
    <View style={shimmerStyles.movieCard}>
        <ShimmerLoader width={width * 0.42} height={width * 0.42 * 1.4} borderRadius={BorderRadius.xl} />
        <View style={{ padding: Spacing.sm }}>
            <ShimmerLoader width={width * 0.35} height={14} borderRadius={4} style={{ marginTop: 8 }} />
            <ShimmerLoader width={width * 0.25} height={10} borderRadius={4} style={{ marginTop: 6 }} />
        </View>
    </View>
);

export const ListShimmer: React.FC = () => (
    <View style={shimmerStyles.listContainer}>
        {[0, 1, 2].map((i) => (
            <View key={i} style={shimmerStyles.listItem}>
                <ShimmerLoader width={100} height={140} borderRadius={BorderRadius.lg} />
                <View style={{ flex: 1, marginLeft: Spacing.md }}>
                    <ShimmerLoader width={180} height={16} borderRadius={4} />
                    <ShimmerLoader width={120} height={12} borderRadius={4} style={{ marginTop: 8 }} />
                    <ShimmerLoader width={80} height={12} borderRadius={4} style={{ marginTop: 8 }} />
                </View>
            </View>
        ))}
    </View>
);

const shimmerStyles = StyleSheet.create({
    movieCard: {
        width: width * 0.42,
        marginRight: Spacing.md,
    },
    listContainer: {
        paddingHorizontal: Spacing.lg,
    },
    listItem: {
        flexDirection: 'row',
        marginBottom: Spacing.md,
    },
});
