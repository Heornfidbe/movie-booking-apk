import {
    collection,
    query,
    where,
    getDocs,
    doc,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    runTransaction,
    Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Show } from '../types';

const COLLECTION = 'shows';

export const fetchShows = async (): Promise<Show[]> => {
    const snapshot = await getDocs(collection(db, COLLECTION));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
};

export const fetchShowsByMovieAndTheatre = async (
    movieId: string,
    theatreId: string,
    date?: string
): Promise<Show[]> => {
    const constraints = [
        where('movieId', '==', movieId),
        where('theatreId', '==', theatreId)
    ];

    if (date) {
        constraints.push(where('date', '==', date));
    }

    const q = query(collection(db, COLLECTION), ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
};

export const fetchShowsByMovie = async (movieId: string): Promise<Show[]> => {
    const q = query(collection(db, COLLECTION), where('movieId', '==', movieId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
};

export const subscribeToShows = (
    callback: (shows: Show[]) => void,
    errorCallback?: (error: Error) => void
): Unsubscribe => {
    return onSnapshot(
        collection(db, COLLECTION),
        (snapshot) => {
            const shows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
            callback(shows);
        },
        (error) => {
            if (errorCallback) errorCallback(error);
        }
    );
};

export const subscribeToShowsByCityAndDate = (
    cityId: string,
    date: string,
    callback: (shows: Show[]) => void,
    errorCallback?: (error: Error) => void
): Unsubscribe => {
    const q = query(
        collection(db, COLLECTION),
        where('cityId', '==', cityId),
        where('date', '==', date)
    );
    return onSnapshot(
        q,
        (snapshot) => {
            const shows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
            callback(shows);
        },
        (error) => {
            if (errorCallback) errorCallback(error);
        }
    );
};

export const subscribeToShowsByCity = (
    cityId: string,
    callback: (shows: Show[]) => void,
    errorCallback?: (error: Error) => void
): Unsubscribe => {
    const q = query(collection(db, COLLECTION), where('cityId', '==', cityId));
    return onSnapshot(
        q,
        (snapshot) => {
            const shows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
            callback(shows);
        },
        (error) => {
            if (errorCallback) errorCallback(error);
        }
    );
};

export const subscribeToShowsByTheatre = (
    theatreId: string,
    callback: (shows: Show[]) => void,
    errorCallback?: (error: Error) => void
): Unsubscribe => {
    const q = query(collection(db, COLLECTION), where('theatreId', '==', theatreId));
    return onSnapshot(
        q,
        (snapshot) => {
            const shows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Show));
            callback(shows);
        },
        (error) => {
            if (errorCallback) errorCallback(error);
        }
    );
};

export const bookSeats = async (
    showId: string,
    seatIds: string[]
): Promise<void> => {
    const showRef = doc(db, COLLECTION, showId);

    await runTransaction(db, async (transaction) => {
        const showDoc = await transaction.get(showRef);
        if (!showDoc.exists()) {
            throw new Error('Show not found');
        }

        const data = showDoc.data();
        const currentBooked: string[] = data.bookedSeats || [];

        // Check for conflicts
        const conflicts = seatIds.filter((s) => currentBooked.includes(s));
        if (conflicts.length > 0) {
            throw new Error(`Seats ${conflicts.join(', ')} are already booked`);
        }

        transaction.update(showRef, {
            bookedSeats: [...currentBooked, ...seatIds],
        });
    });
};

export const releaseSeats = async (
    showId: string,
    seatIds: string[]
): Promise<void> => {
    const showRef = doc(db, COLLECTION, showId);

    await runTransaction(db, async (transaction) => {
        const showDoc = await transaction.get(showRef);
        if (!showDoc.exists()) throw new Error('Show not found');

        const data = showDoc.data();
        const currentBooked: string[] = data.bookedSeats || [];

        transaction.update(showRef, {
            bookedSeats: currentBooked.filter((s) => !seatIds.includes(s)),
        });
    });
};

export const addShow = async (show: Omit<Show, 'id'>): Promise<string> => {
    const docRef = await addDoc(collection(db, COLLECTION), show);
    return docRef.id;
};

export const updateShow = async (id: string, data: Partial<Show>): Promise<void> => {
    await updateDoc(doc(db, COLLECTION, id), data);
};

export const deleteShow = async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COLLECTION, id));
};
