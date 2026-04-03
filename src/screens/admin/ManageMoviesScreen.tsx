import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    Image,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { EmptyState } from '../../components/EmptyState';
import { ListShimmer } from '../../components/ShimmerLoader';
import { subscribeToMovies, deleteMovie } from '../../services/movies';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Movie } from '../../types';
import { SearchBar } from '../../components/SearchBar';

export const ManageMoviesScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const unsub = subscribeToMovies((data) => {
            setMovies(data);
            setLoading(false);
        });
        return unsub;
    }, []);

    const handleDelete = useCallback((movie: Movie) => {
        Alert.alert('Delete Movie', `Delete "${movie.title}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await deleteMovie(movie.id);
                        Toast.show({ type: 'success', text1: 'Movie deleted' });
                    } catch (err: any) {
                        Toast.show({ type: 'error', text1: 'Failed', text2: err.message });
                    }
                },
            },
        ]);
    }, []);

    const filteredMovies = useMemo(() => {
        return movies.filter(movie =>
            movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            movie.genre?.some(g => g.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }, [movies, searchQuery]);

    const renderItem = useCallback(
        ({ item, index }: { item: Movie; index: number }) => (
            <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
                <View style={styles.card}>
                    <Image source={{ uri: item.posterUrl }} style={styles.poster} />
                    <View style={styles.info}>
                        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.meta}>{item.language} • {item.duration} min • ⭐ {item.rating}</Text>
                        <Text style={styles.genre} numberOfLines={1}>{item.genre?.join(', ')}</Text>
                        <View style={styles.actions}>
                            <TouchableOpacity
                                style={styles.editBtn}
                                onPress={() => navigation.navigate('AddEditMovie', { movie: item })}
                            >
                                <Ionicons name="create-outline" size={16} color={Colors.info} />
                                <Text style={styles.editText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                                <Ionicons name="trash-outline" size={16} color={Colors.error} />
                                <Text style={styles.deleteText}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Animated.View>
        ),
        [handleDelete, navigation]
    );

    return (
        <GradientBackground>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Manage Movies</Text>
                <TouchableOpacity
                    onPress={() => navigation.navigate('AddEditMovie', {})}
                    style={styles.addBtn}
                >
                    <Ionicons name="add" size={24} color="#FFF" />
                </TouchableOpacity>
            </View>

            <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search movies by title or genre..."
            />

            {loading ? (
                <ListShimmer />
            ) : (
                <FlatList
                    data={filteredMovies}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <EmptyState icon="film-outline" title="No Movies" message="Add your first movie" />
                    }
                />
            )}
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
    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    list: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.huge,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.xl,
        marginBottom: Spacing.md,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
    },
    poster: {
        width: 85,
        height: 120,
    },
    info: {
        flex: 1,
        padding: Spacing.md,
    },
    title: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    meta: {
        fontSize: 11,
        color: Colors.textTertiary,
        marginBottom: 2,
    },
    genre: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
    },
    actions: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    editBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 4,
        borderRadius: BorderRadius.sm,
        backgroundColor: '#EFF6FF',
    },
    editText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.info,
    },
    deleteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 4,
        borderRadius: BorderRadius.sm,
        backgroundColor: '#FFF5F5',
    },
    deleteText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.error,
    },
});
