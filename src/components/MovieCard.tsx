import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { BorderRadius, Spacing } from '../constants/spacing';
import { Movie } from '../types';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.42;

interface MovieCardProps {
    movie: Movie;
    onPress: () => void;
    index?: number;
    variant?: 'horizontal' | 'vertical';
}

export const MovieCard: React.FC<MovieCardProps> = React.memo(({
    movie,
    onPress,
    index = 0,
    variant = 'horizontal',
}) => {
    if (variant === 'vertical') {
        return (
            <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
                <TouchableOpacity
                    style={styles.verticalCard}
                    onPress={onPress}
                    activeOpacity={0.85}
                >
                    <Image
                        source={{ uri: movie.posterUrl }}
                        style={styles.verticalPoster}
                        resizeMode="cover"
                    />
                    <View style={styles.verticalInfo}>
                        <Text style={styles.title} numberOfLines={2}>{movie.title}</Text>
                        <Text style={styles.genre} numberOfLines={1}>
                            {movie.genre?.join(' • ')}
                        </Text>
                        <View style={styles.metaRow}>
                            <View style={styles.ratingBadge}>
                                <Ionicons name="star" size={12} color={Colors.ratingGold} />
                                <Text style={styles.ratingText}>{movie.rating}/10</Text>
                            </View>
                            <Text style={styles.language}>{movie.language}</Text>
                        </View>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        );
    }

    return (
        <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
            <TouchableOpacity
                style={styles.card}
                onPress={onPress}
                activeOpacity={0.85}
            >
                <Image
                    source={{ uri: movie.posterUrl }}
                    style={styles.poster}
                    resizeMode="cover"
                />
                <View style={styles.cardOverlay}>
                    <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={10} color={Colors.ratingGold} />
                        <Text style={styles.ratingSmall}>{movie.rating}/10</Text>
                    </View>
                </View>
                <View style={styles.infoContainer}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{movie.title}</Text>
                    <Text style={styles.cardGenre} numberOfLines={1}>
                        {movie.genre?.join(', ')}
                    </Text>
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
});

const styles = StyleSheet.create({
    card: {
        width: CARD_WIDTH,
        marginRight: Spacing.md,
        borderRadius: BorderRadius.xl,
        backgroundColor: Colors.surface,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        overflow: 'hidden',
    },
    poster: {
        width: '100%',
        height: CARD_WIDTH * 1.4,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
    },
    cardOverlay: {
        position: 'absolute',
        top: Spacing.sm,
        right: Spacing.sm,
    },
    infoContainer: {
        padding: Spacing.md,
    },
    cardTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    cardGenre: {
        fontSize: 11,
        color: Colors.textTertiary,
    },
    // Vertical card styles
    verticalCard: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        marginBottom: Spacing.md,
        marginHorizontal: Spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
        overflow: 'hidden',
    },
    verticalPoster: {
        width: 100,
        height: 140,
    },
    verticalInfo: {
        flex: 1,
        padding: Spacing.md,
        justifyContent: 'center',
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: 4,
    },
    genre: {
        fontSize: 12,
        color: Colors.textTertiary,
        marginBottom: Spacing.sm,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF8E1',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: BorderRadius.full,
        gap: 3,
    },
    ratingText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    ratingSmall: {
        fontSize: 10,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    language: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
});
