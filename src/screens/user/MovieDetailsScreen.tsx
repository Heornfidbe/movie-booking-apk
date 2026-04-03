import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    StatusBar,
    ActivityIndicator,
    FlatList,
} from 'react-native';
import Animated, {
    FadeInDown,
    FadeInUp,
    useSharedValue,
    useAnimatedStyle,
    useAnimatedScrollHandler,
    interpolate,
    Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { format, addDays, parseISO } from 'date-fns';

import { fetchMovieById } from '../../services/movies';
import { fetchTheatresByCity } from '../../services/theatres';
import { fetchShowsByMovieAndTheatre } from '../../services/shows';
import { useCityStore } from '../../store/cityStore';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Movie, Theatre, Show } from '../../types';
import { TheaterMap } from '../../components/TheaterMap';

const { width, height } = Dimensions.get('window');
const BANNER_HEIGHT = height * 0.45;

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

export const MovieDetailsScreen: React.FC<{ navigation: any; route: any }> = ({
    navigation,
    route,
}) => {
    const { movieId } = route?.params || {};
    const { selectedCity } = useCityStore();
    const [movie, setMovie] = useState<Movie | null>(null);
    const [theatres, setTheatres] = useState<Theatre[]>([]);
    const [theatreShows, setTheatreShows] = useState<Record<string, Show[]>>({});
    const [loading, setLoading] = useState(true);
    const [loadingShows, setLoadingShows] = useState(false);
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

    const dates = Array.from({ length: 10 }).map((_, i) => {
        const d = addDays(new Date(), i);
        return {
            full: format(d, 'yyyy-MM-dd'),
            day: format(d, 'dd'),
            month: format(d, 'MMM'),
            weekday: format(d, 'EEE'),
        };
    });

    const scrollY = useSharedValue(0);

    const scrollHandler = useAnimatedScrollHandler((event) => {
        scrollY.value = event.contentOffset.y;
    });

    const bannerAnimatedStyle = useAnimatedStyle(() => ({
        transform: [
            {
                translateY: interpolate(
                    scrollY.value,
                    [-BANNER_HEIGHT, 0, BANNER_HEIGHT],
                    [-BANNER_HEIGHT / 2, 0, BANNER_HEIGHT * 0.75],
                    Extrapolation.CLAMP
                ),
            },
            {
                scale: interpolate(
                    scrollY.value,
                    [-BANNER_HEIGHT, 0],
                    [2, 1],
                    Extrapolation.CLAMP
                ),
            },
        ],
        opacity: interpolate(
            scrollY.value,
            [0, BANNER_HEIGHT * 0.6],
            [1, 0.3],
            Extrapolation.CLAMP
        ),
    }));

    useEffect(() => {
        if (movieId) {
            loadMovie();
        } else {
            setLoading(false);
        }
    }, [movieId]);

    useEffect(() => {
        if (movie && selectedCity) {
            loadTheatresAndShows();
        }
    }, [movie, selectedCity, selectedDate]);

    const loadMovie = async () => {
        try {
            const data = await fetchMovieById(movieId);
            setMovie(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const loadTheatresAndShows = async () => {
        if (!selectedCity || !movie) return;
        setLoadingShows(true);
        try {
            const theatreList = await fetchTheatresByCity(selectedCity.id);
            setTheatres(theatreList);

            const showsMap: Record<string, Show[]> = {};
            for (const theatre of theatreList) {
                const shows = await fetchShowsByMovieAndTheatre(movie.id, theatre.id, selectedDate);
                if (shows.length > 0) {
                    showsMap[theatre.id] = shows;
                }
            }
            setTheatreShows(showsMap);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingShows(false);
        }
    };

    if (loading || !movie) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    const theatresWithShows = theatres.filter((t) => theatreShows[t.id]?.length > 0);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Back button */}
            <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backButton}
            >
                <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>

            {/* Animated Banner */}
            <Animated.View style={[styles.bannerContainer, bannerAnimatedStyle]}>
                <Image
                    source={{ uri: movie.bannerUrl || movie.posterUrl }}
                    style={styles.banner}
                    resizeMode="cover"
                />
                <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.8)'] as [string, string]}
                    style={styles.bannerOverlay}
                />
                <View style={styles.bannerContent}>
                    <Text style={styles.movieTitle}>{movie.title}</Text>
                    <View style={styles.metaRow}>
                        <View style={styles.ratingBadge}>
                            <Ionicons name="star" size={14} color={Colors.ratingGold} />
                            <Text style={styles.ratingText}>{movie.rating}/10</Text>
                        </View>
                        <Text style={styles.metaText}>{movie.duration} min</Text>
                        <Text style={styles.metaDot}>•</Text>
                        <Text style={styles.metaText}>{movie.language}</Text>
                    </View>
                    <View style={styles.genreRow}>
                        {movie.genre?.map((g, i) => (
                            <View key={i} style={styles.genreChip}>
                                <Text style={styles.genreText}>{g}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </Animated.View>

            {/* Content */}
            <AnimatedScrollView
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={{ height: BANNER_HEIGHT - 30 }} />

                <View style={styles.contentCard}>
                    {/* About */}
                    <Animated.View entering={FadeInDown.delay(100)}>
                        <Text style={styles.sectionTitle}>About the Movie</Text>
                        <Text style={styles.description}>{movie.description}</Text>
                    </Animated.View>

                    {/* Release Info */}
                    <Animated.View entering={FadeInDown.delay(200)} style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                            <Text style={styles.infoLabel}>Release</Text>
                            <Text style={styles.infoValue}>
                                {movie.releaseDate ? (
                                    (() => {
                                        try {
                                            return new Date(movie.releaseDate).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric',
                                            });
                                        } catch (e) {
                                            return movie.releaseDate;
                                        }
                                    })()
                                ) : 'N/A'}
                            </Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Ionicons name="time-outline" size={20} color={Colors.primary} />
                            <Text style={styles.infoLabel}>Duration</Text>
                            <Text style={styles.infoValue}>{movie.duration} min</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Ionicons name="language-outline" size={20} color={Colors.primary} />
                            <Text style={styles.infoLabel}>Language</Text>
                            <Text style={styles.infoValue}>{movie.language}</Text>
                        </View>
                    </Animated.View>

                    {/* Theatres */}
                    <Animated.View entering={FadeInDown.delay(300)}>
                        <Text style={styles.sectionTitle}>
                            {selectedCity ? `Theatres in ${selectedCity.name}` : 'Select a city to see theatres'}
                        </Text>

                        {/* Date Selector */}
                        <View style={styles.dateSelectorContainer}>
                            <FlatList
                                horizontal
                                data={dates}
                                keyExtractor={(item) => item.full}
                                showsHorizontalScrollIndicator={false}
                                renderItem={({ item }) => {
                                    const isSelected = item.full === selectedDate;
                                    return (
                                        <TouchableOpacity
                                            style={[styles.dateCard, isSelected && styles.dateCardActive]}
                                            onPress={() => setSelectedDate(item.full)}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={[styles.dateWeekday, isSelected && styles.textWhite]}>{item.weekday}</Text>
                                            <Text style={[styles.dateDay, isSelected && styles.textWhite]}>{item.day}</Text>
                                            <Text style={[styles.dateMonth, isSelected && styles.textWhite]}>{item.month}</Text>
                                        </TouchableOpacity>
                                    );
                                }}
                            />
                        </View>

                        {theatresWithShows.length > 0 && (
                            <TheaterMap theatres={theatresWithShows} />
                        )}

                        {loadingShows ? (
                            <ActivityIndicator color={Colors.primary} style={{ marginVertical: Spacing.xl }} />
                        ) : theatresWithShows.length === 0 ? (
                            <View style={styles.noTheatres}>
                                <Ionicons name="business-outline" size={40} color={Colors.textTertiary} />
                                <Text style={styles.noTheatresText}>
                                    {selectedCity
                                        ? 'No shows available in this city'
                                        : 'Select a city from the home screen'}
                                </Text>
                            </View>
                        ) : (
                            theatresWithShows.map((theatre) => (
                                <View key={theatre.id} style={styles.theatreCard}>
                                    <View style={styles.theatreHeader}>
                                        <View>
                                            <Text style={styles.theatreName}>{theatre.name}</Text>
                                            <Text style={styles.theatreLocation}>{theatre.location}</Text>
                                        </View>
                                    </View>
                                    <View style={styles.showsRow}>
                                        {theatreShows[theatre.id]?.map((show) => (
                                            <TouchableOpacity
                                                key={show.id}
                                                style={styles.showChip}
                                                onPress={() =>
                                                    navigation.navigate('SeatSelection', {
                                                        showId: show.id,
                                                        movieId: movie.id,
                                                        theatreId: theatre.id,
                                                        movieTitle: movie.title,
                                                        theatreName: theatre.name,
                                                        showTime: show.time,
                                                        showDate: show.date,
                                                        price: show.price,
                                                        totalSeats: show.totalSeats,
                                                        bookedSeats: show.bookedSeats || [],
                                                        posterUrl: movie.posterUrl,
                                                    })
                                                }
                                            >
                                                <Text style={styles.showTime}>{show.time}</Text>
                                                <Text style={styles.showPrice}>₹{show.price}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            ))
                        )}
                    </Animated.View>
                </View>
            </AnimatedScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.background,
    },
    backButton: {
        position: 'absolute',
        top: 48,
        left: Spacing.lg,
        zIndex: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.4)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bannerContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: BANNER_HEIGHT,
        zIndex: 0,
    },
    banner: {
        width: '100%',
        height: '100%',
    },
    bannerOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    bannerContent: {
        position: 'absolute',
        bottom: 40,
        left: Spacing.xl,
        right: Spacing.xl,
    },
    movieTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#FFF',
        marginBottom: Spacing.sm,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,184,0,0.2)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: BorderRadius.full,
        gap: 4,
    },
    ratingText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#FFF',
    },
    metaText: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '500',
    },
    metaDot: {
        color: 'rgba(255,255,255,0.5)',
    },
    genreRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    genreChip: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    genreText: {
        fontSize: 11,
        color: '#FFF',
        fontWeight: '500',
    },
    scrollContent: {
        paddingBottom: Spacing.huge,
    },
    contentCard: {
        backgroundColor: Colors.background,
        borderTopLeftRadius: BorderRadius.xxl,
        borderTopRightRadius: BorderRadius.xxl,
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.xxl,
        minHeight: height * 0.6,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
        marginTop: Spacing.lg,
    },
    description: {
        fontSize: 14,
        color: Colors.textSecondary,
        lineHeight: 22,
    },
    infoGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: Spacing.xl,
        gap: Spacing.sm,
    },
    infoItem: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    infoLabel: {
        fontSize: 11,
        color: Colors.textTertiary,
        marginTop: 4,
    },
    infoValue: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginTop: 2,
        textAlign: 'center',
    },
    // Theatre cards
    theatreCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    theatreHeader: {
        marginBottom: Spacing.md,
    },
    theatreName: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    theatreLocation: {
        fontSize: 12,
        color: Colors.textTertiary,
        marginTop: 2,
    },
    showsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    showChip: {
        borderWidth: 1.5,
        borderColor: Colors.primary,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        alignItems: 'center',
    },
    showTime: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
    showPrice: {
        fontSize: 10,
        color: Colors.textTertiary,
        marginTop: 2,
    },
    noTheatres: {
        alignItems: 'center',
        paddingVertical: Spacing.xxxl,
    },
    noTheatresText: {
        fontSize: 14,
        color: Colors.textTertiary,
        textAlign: 'center',
        marginTop: Spacing.md,
    },
    // Date Selector Styles
    dateSelectorContainer: {
        marginBottom: Spacing.lg,
    },
    dateCard: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 60,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.lg,
        backgroundColor: Colors.surface,
        marginRight: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.borderLight,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    dateCardActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    dateWeekday: {
        fontSize: 10,
        color: Colors.textTertiary,
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    dateDay: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginVertical: 2,
    },
    dateMonth: {
        fontSize: 10,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    textWhite: {
        color: '#FFF',
    },
});
