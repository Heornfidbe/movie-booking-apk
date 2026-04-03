import { useState, useEffect } from 'react';
import { subscribeToShows, fetchShowsByMovieAndTheatre } from '../services/shows';
import { Show } from '../types';

export const useShows = (movieId?: string, theatreId?: string, date?: string) => {
    const [shows, setShows] = useState<Show[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (movieId && theatreId) {
            setLoading(true);
            fetchShowsByMovieAndTheatre(movieId, theatreId, date)
                .then(setShows)
                .catch((err) => setError(err.message))
                .finally(() => setLoading(false));
            return;
        }

        const unsub = subscribeToShows(
            (data: Show[]) => {
                setShows(data);
                setLoading(false);
            },
            (err: Error) => {
                setError(err.message);
                setLoading(false);
            }
        );

        return unsub;
    }, [movieId, theatreId, date]);

    return { shows, loading, error };
};
