import {
    collection,
    query,
    where,
    getDocs,
    getDoc,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    orderBy,
    serverTimestamp,
    Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Movie } from '../types';

const COLLECTION = 'movies';

export const fetchMovies = async (): Promise<Movie[]> => {
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Movie));
};

export const fetchMovieById = async (id: string): Promise<Movie | null> => {
    const docRef = doc(db, COLLECTION, id);
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) return null;
    return { id: snapshot.id, ...snapshot.data() } as Movie;
};

export const subscribeToMovies = (
    callback: (movies: Movie[]) => void,
    errorCallback?: (error: Error) => void
): Unsubscribe => {
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
        q,
        (snapshot) => {
            const movies = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Movie));
            callback(movies);
        },
        (error) => {
            if (errorCallback) errorCallback(error);
        }
    );
};

export const addMovie = async (movie: Omit<Movie, 'id' | 'createdAt'>): Promise<string> => {
    const docRef = await addDoc(collection(db, COLLECTION), {
        ...movie,
        createdAt: serverTimestamp(),
    });
    return docRef.id;
};

export const updateMovie = async (id: string, data: Partial<Movie>): Promise<void> => {
    await updateDoc(doc(db, COLLECTION, id), data);
};

export const deleteMovie = async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COLLECTION, id));
};

export const searchMovies = async (searchTerm: string): Promise<Movie[]> => {
    const allMovies = await fetchMovies();
    const term = searchTerm.toLowerCase();
    return allMovies.filter(
        (m) =>
            m.title.toLowerCase().includes(term) ||
            m.language.toLowerCase().includes(term) ||
            m.genre.some((g) => g.toLowerCase().includes(term))
    );
};
