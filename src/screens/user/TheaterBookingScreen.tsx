import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, addDays, parseISO } from 'date-fns';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { subscribeToShowsByTheatre } from '../../services/shows';
import { fetchMovies } from '../../services/movies';
import { fetchTheatreById } from '../../services/theatres';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Show, Movie, Theatre } from '../../types';
import { GradientBackground } from '../../components/GradientBackground';
import { EmptyState } from '../../components/EmptyState';

export const TheaterBookingScreen: React.FC<{ navigation: any; route: any }> = ({
    navigation,
    route,
}) => {
    const { theatreId } = route?.params || {};
    const [theatre, setTheatre] = useState<Theatre | null>(null);
    const [allShows, setAllShows] = useState<Show[]>([]);
    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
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

    useEffect(() => {
        if (!theatreId) {
            setLoading(false);
            return;
        }
        const loadInitial = async () => {
            try {
                const [theatreData, moviesData] = await Promise.all([
                    fetchTheatreById(theatreId),
                    fetchMovies(),
                ]);
                setTheatre(theatreData);
                setMovies(moviesData);
            } catch (err) {
                console.error(err);
            }
        };

        loadInitial();

        const unsub = subscribeToShowsByTheatre(theatreId, (shows) => {
            setAllShows(shows);
            setLoading(false);
        });

        return unsub;
    }, [theatreId]);

    const getMovie = (id: string) => movies.find(m => m.id === id);

    // Group shows by movie for the selected date
    const showsForDate = allShows.filter(s => s.date === selectedDate);
    const movieGroups = Array.from(new Set(showsForDate.map(s => s.movieId))).map(movieId => {
        const movie = getMovie(movieId);
        return {
            movie,
            shows: showsForDate.filter(s => s.movieId === movieId).sort((a, b) => a.time.localeCompare(b.time)),
        };
    }).filter(group => group.movie);

    if (loading || !theatre) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <GradientBackground>
            <StatusBar barStyle="dark-content" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle}>{theatre.name}</Text>
                    <Text style={styles.headerSubtitle}>{theatre.location}</Text>
                </View>
            </View>

            {/* Date Selector */}
            <View style={styles.dateContainer}>
                <FlatList
                    horizontal
                    data={dates}
                    keyExtractor={(item) => item.full}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.dateList}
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

            <FlatList
                data={movieGroups}
                keyExtractor={(item) => item.movie!.id}
                contentContainerStyle={styles.movieList}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <EmptyState
                        icon="film-outline"
                        title="No Shows Today"
                        message="Try selecting another date"
                    />
                }
                renderItem={({ item, index }) => (
                    <Animated.View entering={FadeInDown.delay(index * 100).springify()} style={styles.movieCard}>
                        <View style={styles.movieInfo}>
                            <Image source={{ uri: item.movie!.posterUrl }} style={styles.poster} />
                            <View style={styles.movieText}>
                                <Text style={styles.movieTitle}>{item.movie!.title}</Text>
                                <Text style={styles.movieMeta}>{item.movie!.language} • {item.movie!.genre?.join(', ')}</Text>
                                <View style={styles.ratingRow}>
                                    <Ionicons name="star" size={14} color={Colors.ratingGold} />
                                    <Text style={styles.ratingText}>{item.movie!.rating}/10</Text>
                                </View>
                            </View>
                        </View>
                        <View style={styles.showtimeGrid}>
                            {item.shows.map((show) => (
                                <TouchableOpacity
                                    key={show.id}
                                    style={styles.showButton}
                                    onPress={() => navigation.navigate('SeatSelection', {
                                        showId: show.id,
                                        movieId: item.movie!.id,
                                        theatreId: theatre.id,
                                        movieTitle: item.movie!.title,
                                        theatreName: theatre.name,
                                        showTime: show.time,
                                        showDate: show.date,
                                        price: show.price,
                                        totalSeats: show.totalSeats,
                                        bookedSeats: show.bookedSeats || [],
                                    })}
                                >
                                    <Text style={styles.showTimeText}>{show.time}</Text>
                                    <Text style={styles.showPriceText}>₹{show.price}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Animated.View>
                )}
            />
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    loadingContainer: { flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: 50, paddingBottom: Spacing.md },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
    headerInfo: { marginLeft: Spacing.md, flex: 1 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
    headerSubtitle: { fontSize: 12, color: Colors.textTertiary, marginTop: 2 },
    dateContainer: { backgroundColor: '#FFF', paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
    dateList: { paddingHorizontal: Spacing.lg },
    dateCard: { alignItems: 'center', width: 60, paddingVertical: Spacing.sm, borderRadius: BorderRadius.lg, backgroundColor: '#F8F9FA', marginRight: Spacing.md, borderWidth: 1, borderColor: '#EEE' },
    dateCardActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    dateWeekday: { fontSize: 10, color: Colors.textTertiary, textTransform: 'uppercase', fontWeight: '700' },
    dateDay: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, marginVertical: 2 },
    dateMonth: { fontSize: 10, color: Colors.textSecondary, fontWeight: '600' },
    textWhite: { color: '#FFF' },
    movieList: { padding: Spacing.lg, paddingBottom: Spacing.huge },
    movieCard: { backgroundColor: '#FFF', borderRadius: BorderRadius.xl, padding: Spacing.lg, marginBottom: Spacing.lg, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
    movieInfo: { flexDirection: 'row', marginBottom: Spacing.lg },
    poster: { width: 70, height: 100, borderRadius: BorderRadius.md },
    movieText: { flex: 1, marginLeft: Spacing.md },
    movieTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
    movieMeta: { fontSize: 12, color: Colors.textTertiary, marginTop: 4 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
    ratingText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
    showtimeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    showButton: { borderWidth: 1.5, borderColor: Colors.primary, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, alignItems: 'center', minWidth: 80 },
    showTimeText: { fontSize: 14, fontWeight: '800', color: Colors.primary },
    showPriceText: { fontSize: 10, color: Colors.textTertiary, marginTop: 2 },
});
