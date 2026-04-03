import {
    collection,
    getDocs,
    onSnapshot,
    Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { City } from '../types';

const COLLECTION = 'cities';

export const fetchCities = async (): Promise<City[]> => {
    const snapshot = await getDocs(collection(db, COLLECTION));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as City));
};

export const subscribeToCities = (
    callback: (cities: City[]) => void
): Unsubscribe => {
    return onSnapshot(collection(db, COLLECTION), (snapshot) => {
        const cities = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as City));
        callback(cities);
    });
};
