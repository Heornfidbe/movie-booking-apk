import { useState, useEffect } from 'react';
import { subscribeToTheatres, fetchTheatresByCity } from '../services/theatres';
import { Theatre } from '../types';

export const useTheatres = (cityId?: string) => {
    const [theatres, setTheatres] = useState<Theatre[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (cityId) {
            setLoading(true);
            fetchTheatresByCity(cityId)
                .then(setTheatres)
                .catch((err) => setError(err.message))
                .finally(() => setLoading(false));
            return;
        }

        const unsub = subscribeToTheatres(
            (data) => {
                setTheatres(data);
                setLoading(false);
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        return unsub;
    }, [cityId]);

    return { theatres, loading, error };
};
