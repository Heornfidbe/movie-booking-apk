import { useState, useEffect } from 'react';
import { subscribeToMovies, fetchMovies } from '../services/movies';
import { Movie } from '../types';

export const useMovies = (autoSubscribe = true) => {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!autoSubscribe) {
            fetchMovies()
                .then(setMovies)
                .catch((err) => setError(err.message))
                .finally(() => setLoading(false));
            return;
        }

        const unsub = subscribeToMovies(
            (data) => {
                setMovies(data);
                setLoading(false);
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        return unsub;
    }, [autoSubscribe]);

    return { movies, loading, error };
};

export const useUpcomingMovies = () => {
    const { movies, loading, error } = useMovies();
    const upcoming = movies.filter((m) => !m.isNewRelease);
    return { upcoming, loading, error };
};

export const useNewReleases = () => {
    const { movies, loading, error } = useMovies();
    const newReleases = movies.filter((m) => m.isNewRelease);
    return { newReleases, loading, error };
};
