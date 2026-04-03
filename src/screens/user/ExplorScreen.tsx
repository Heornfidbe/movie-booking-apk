import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, StatusBar } from 'react-native';
import { Colors } from '../../constants/colors';
import { TheaterMap } from '../../components/TheaterMap';
import { fetchTheatresByCity } from '../../services/theatres';
import { subscribeToShowsByCityAndDate } from '../../services/shows';
import { fetchMovies } from '../../services/movies';
import { useCityStore } from '../../store/cityStore';
import { Theatre, Show, Movie } from '../../types';
import { format } from 'date-fns';

export const ExplorScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const { selectedCity } = useCityStore();
    const [theatres, setTheatres] = useState<Theatre[]>([]);
    const [showData, setShowData] = useState<Record<string, string[]>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!selectedCity) return;

        let unsub: (() => void) | undefined;

        const loadData = async () => {
            setLoading(true);
            try {
                const theatreList = await fetchTheatresByCity(selectedCity.id);
                setTheatres(theatreList);

                const allMovies = await fetchMovies();
                const movieMap: Record<string, string> = {};
                allMovies.forEach(m => { movieMap[m.id] = m.title; });

                const today = format(new Date(), 'yyyy-MM-dd');

                unsub = subscribeToShowsByCityAndDate(selectedCity.id, today, (shows) => {
                    const data: Record<string, string[]> = {};
                    shows.forEach(show => {
                        if (!data[show.theatreId]) data[show.theatreId] = [];
                        const movieTitle = movieMap[show.movieId];
                        if (movieTitle && !data[show.theatreId].includes(movieTitle)) {
                            data[show.theatreId].push(movieTitle);
                        }
                    });
                    setShowData(data);
                });

            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        loadData();

        return () => {
            if (unsub) unsub();
        };
    }, [selectedCity]);

    if (!selectedCity) {
        return (
            <View style={styles.center}>
                <Text style={styles.text}>Please select a city first</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.header}>
                <Text style={styles.title}>Explore Theatres</Text>
                <Text style={styles.subtitle}>{selectedCity.name}</Text>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <View style={styles.mapContainer}>
                    <TheaterMap
                        theatres={theatres}
                        height="100%"
                        showData={showData}
                        onTheaterSelect={(id) => navigation.navigate('Home', {
                            screen: 'TheaterBooking',
                            params: { theatreId: id }
                        })}
                    />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 20,
        backgroundColor: '#FFF',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.textPrimary,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginTop: 4,
    },
    mapContainer: {
        flex: 1,
        marginTop: -16, // Offset the default margin in TheaterMap
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        color: Colors.textSecondary,
        fontSize: 16,
    }
});
