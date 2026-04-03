import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    RefreshControl,
    Dimensions,
    Modal,
    ScrollView,
    StatusBar,
} from 'react-native';
import Animated, { FadeInDown, FadeInRight, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { GradientBackground } from '../../components/GradientBackground';
import { MovieCard } from '../../components/MovieCard';
import { MovieCardShimmer } from '../../components/ShimmerLoader';
import { EmptyState } from '../../components/EmptyState';
import { useAuthStore } from '../../store/authStore';
import { useCityStore } from '../../store/cityStore';
import { subscribeToMovies } from '../../services/movies';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Movie } from '../../types';

const { width } = Dimensions.get('window');

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { user, logout } = useAuthStore();
    const { cities, selectedCity, loadCities, selectCity } = useCityStore();

    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showCityModal, setShowCityModal] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);

    useEffect(() => {
        loadCities();
        const unsub = subscribeToMovies((data) => {
            setMovies(data);
            setLoading(false);
            setRefreshing(false);
        });
        return unsub;
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        const unsub = subscribeToMovies((data) => {
            setMovies(data);
            setRefreshing(false);
        });
        return () => unsub();
    }, []);

    const languages = useMemo(() => {
        const langs = [...new Set(movies.map((m) => m.language))];
        return langs;
    }, [movies]);

    const filteredMovies = useMemo(() => {
        let filtered = movies;
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(
                (m) =>
                    m.title.toLowerCase().includes(q) ||
                    m.language.toLowerCase().includes(q) ||
                    m.genre.some((g) => g.toLowerCase().includes(q))
            );
        }
        if (selectedLanguage) {
            filtered = filtered.filter((m) => m.language === selectedLanguage);
        }
        return filtered;
    }, [movies, searchQuery, selectedLanguage]);

    const newReleases = useMemo(
        () => filteredMovies.filter((m) => m.isNewRelease),
        [filteredMovies]
    );

    const upcoming = useMemo(
        () => filteredMovies.filter((m) => new Date(m.releaseDate) > new Date()),
        [filteredMovies]
    );

    const renderMovieCard = useCallback(
        ({ item, index }: { item: Movie; index: number }) => (
            <MovieCard
                movie={item}
                index={index}
                onPress={() => navigation.navigate('MovieDetails', { movieId: item.id })}
            />
        ),
        [navigation]
    );

    const renderHeader = () => (
        <>
            {/* Header */}
            <LinearGradient
                colors={[Colors.headerGradientStart, Colors.headerGradientEnd] as [string, string]}
                style={styles.header}
            >
                <StatusBar barStyle="light-content" />
                <View style={styles.headerTop}>
                    <View>
                        <Text style={styles.greeting}>Hi, {user?.name?.split(' ')[0] || 'Movie Lover'} 👋</Text>
                        <TouchableOpacity
                            onPress={() => setShowCityModal(true)}
                            style={styles.citySelector}
                        >
                            <Ionicons name="location" size={14} color={Colors.primary} />
                            <Text style={styles.cityText}>
                                {selectedCity?.name || 'Select City'}
                            </Text>
                            <Ionicons name="chevron-down" size={14} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                    <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
                        <Ionicons name="log-out-outline" size={22} color="#FFF" />
                    </TouchableOpacity>
                </View>

                {/* Search */}
                <Animated.View entering={FadeInDown.delay(100)} style={styles.searchContainer}>
                    <Ionicons name="search" size={20} color={Colors.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search movies, genres, languages..."
                        placeholderTextColor={Colors.textTertiary}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={20} color={Colors.textTertiary} />
                        </TouchableOpacity>
                    )}
                </Animated.View>
            </LinearGradient>

            {/* Language Filters */}
            <Animated.View entering={FadeInRight.delay(200)}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.filterScroll}
                    contentContainerStyle={styles.filterContent}
                >
                    <TouchableOpacity
                        style={[styles.filterChip, !selectedLanguage && styles.filterChipActive]}
                        onPress={() => setSelectedLanguage(null)}
                    >
                        <Text
                            style={[
                                styles.filterChipText,
                                !selectedLanguage && styles.filterChipTextActive,
                            ]}
                        >
                            All
                        </Text>
                    </TouchableOpacity>
                    {languages.map((lang) => (
                        <TouchableOpacity
                            key={lang}
                            style={[
                                styles.filterChip,
                                selectedLanguage === lang && styles.filterChipActive,
                            ]}
                            onPress={() =>
                                setSelectedLanguage(selectedLanguage === lang ? null : lang)
                            }
                        >
                            <Text
                                style={[
                                    styles.filterChipText,
                                    selectedLanguage === lang && styles.filterChipTextActive,
                                ]}
                            >
                                {lang}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </Animated.View>

            {/* New Releases */}
            {newReleases.length > 0 && (
                <Animated.View entering={FadeInUp.delay(300)}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>🔥 New Releases</Text>
                        <Text style={styles.sectionCount}>{newReleases.length} movies</Text>
                    </View>
                    <FlatList
                        horizontal
                        data={newReleases}
                        renderItem={renderMovieCard}
                        keyExtractor={(item) => `new-${item.id}`}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.horizontalList}
                        initialNumToRender={5}
                        windowSize={5}
                        maxToRenderPerBatch={5}
                        removeClippedSubviews={true}
                    />
                </Animated.View>
            )}

            {/* Upcoming */}
            {upcoming.length > 0 && (
                <Animated.View entering={FadeInUp.delay(400)}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>🎬 Coming Soon</Text>
                        <Text style={styles.sectionCount}>{upcoming.length} movies</Text>
                    </View>
                    <FlatList
                        horizontal
                        data={upcoming}
                        renderItem={renderMovieCard}
                        keyExtractor={(item) => `upcoming-${item.id}`}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.horizontalList}
                        initialNumToRender={5}
                        windowSize={5}
                        maxToRenderPerBatch={5}
                        removeClippedSubviews={true}
                    />
                </Animated.View>
            )}

            {/* All Movies Header */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>🎥 All Movies</Text>
                <Text style={styles.sectionCount}>{filteredMovies.length} movies</Text>
            </View>
        </>
    );

    if (loading) {
        return (
            <GradientBackground>
                <LinearGradient
                    colors={[Colors.headerGradientStart, Colors.headerGradientEnd] as [string, string]}
                    style={[styles.header, { paddingBottom: Spacing.xxl }]}
                >
                    <StatusBar barStyle="light-content" />
                    <Text style={styles.greeting}>Loading...</Text>
                </LinearGradient>
                <FlatList
                    horizontal
                    data={[1, 2, 3]}
                    renderItem={() => <MovieCardShimmer />}
                    keyExtractor={(i) => String(i)}
                    contentContainerStyle={styles.horizontalList}
                    style={{ marginTop: Spacing.xl }}
                />
            </GradientBackground>
        );
    }

    return (
        <GradientBackground>
            <FlatList
                data={filteredMovies}
                renderItem={({ item, index }) => (
                    <MovieCard
                        movie={item}
                        index={index}
                        variant="vertical"
                        onPress={() => navigation.navigate('MovieDetails', { movieId: item.id })}
                    />
                )}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={
                    <EmptyState
                        icon="film-outline"
                        title="No Movies Found"
                        message={searchQuery ? 'Try different search terms' : 'Movies will appear here'}
                    />
                }
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
                }
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                initialNumToRender={6}
                windowSize={10}
                maxToRenderPerBatch={6}
                updateCellsBatchingPeriod={50}
                removeClippedSubviews={true}
            />

            {/* City Selection Modal */}
            <Modal visible={showCityModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select City</Text>
                            <TouchableOpacity onPress={() => setShowCityModal(false)}>
                                <Ionicons name="close" size={24} color={Colors.textPrimary} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView>
                            {cities.map((city) => (
                                <TouchableOpacity
                                    key={city.id}
                                    style={[
                                        styles.cityItem,
                                        selectedCity?.id === city.id && styles.cityItemActive,
                                    ]}
                                    onPress={() => {
                                        selectCity(city);
                                        setShowCityModal(false);
                                    }}
                                >
                                    <Ionicons
                                        name="location-outline"
                                        size={20}
                                        color={
                                            selectedCity?.id === city.id
                                                ? Colors.primary
                                                : Colors.textSecondary
                                        }
                                    />
                                    <View style={styles.cityInfo}>
                                        <Text
                                            style={[
                                                styles.cityName,
                                                selectedCity?.id === city.id && styles.cityNameActive,
                                            ]}
                                        >
                                            {city.name}
                                        </Text>
                                        {city.state && (
                                            <Text style={styles.cityState}>{city.state}</Text>
                                        )}
                                    </View>
                                    {selectedCity?.id === city.id && (
                                        <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingTop: 50,
        paddingBottom: Spacing.lg,
        paddingHorizontal: Spacing.xl,
        borderBottomLeftRadius: BorderRadius.xxl,
        borderBottomRightRadius: BorderRadius.xxl,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    greeting: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFF',
    },
    citySelector: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
    },
    cityText: {
        fontSize: 13,
        color: '#DDD',
        fontWeight: '500',
    },
    logoutBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.lg,
        height: 46,
        gap: Spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: Colors.textPrimary,
    },
    filterScroll: {
        marginTop: Spacing.lg,
    },
    filterContent: {
        paddingHorizontal: Spacing.lg,
        gap: Spacing.sm,
    },
    filterChip: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    filterChipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    filterChipText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    filterChipTextActive: {
        color: '#FFF',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        marginTop: Spacing.xxl,
        marginBottom: Spacing.md,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    sectionCount: {
        fontSize: 12,
        color: Colors.textTertiary,
    },
    horizontalList: {
        paddingLeft: Spacing.xl,
        paddingRight: Spacing.sm,
    },
    listContent: {
        paddingBottom: Spacing.huge,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: Colors.overlay,
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: BorderRadius.xxl,
        borderTopRightRadius: BorderRadius.xxl,
        maxHeight: '70%',
        paddingBottom: Spacing.huge,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: Spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    cityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.lg,
        paddingHorizontal: Spacing.xl,
        gap: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderLight,
    },
    cityItemActive: {
        backgroundColor: '#FFF0F1',
    },
    cityInfo: {
        flex: 1,
    },
    cityName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    cityNameActive: {
        color: Colors.primary,
    },
    cityState: {
        fontSize: 12,
        color: Colors.textTertiary,
        marginTop: 2,
    },
});
