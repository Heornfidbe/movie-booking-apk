import { create } from 'zustand';
import { City } from '../types';
import { fetchCities } from '../services/cities';

interface CityState {
    cities: City[];
    selectedCity: City | null;
    loading: boolean;
    loadCities: () => Promise<void>;
    selectCity: (city: City) => void;
}

export const useCityStore = create<CityState>((set) => ({
    cities: [],
    selectedCity: null,
    loading: false,

    loadCities: async () => {
        set({ loading: true });
        try {
            const cities = await fetchCities();
            set({ cities, loading: false });
        } catch {
            set({ loading: false });
        }
    },

    selectCity: (city) => set({ selectedCity: city }),
}));
