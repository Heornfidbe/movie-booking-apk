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
    Unsubscribe,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { Theatre } from '../types';

const COLLECTION = 'theatres';

export const fetchTheatres = async (): Promise<Theatre[]> => {
    const snapshot = await getDocs(collection(db, COLLECTION));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Theatre));
};

export const fetchTheatreById = async (id: string): Promise<Theatre> => {
    const docRef = doc(db, COLLECTION, id);
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) throw new Error('Theatre not found');
    return { id: snapshot.id, ...snapshot.data() } as Theatre;
};

export const fetchTheatresByCity = async (cityId: string): Promise<Theatre[]> => {
    const q = query(collection(db, COLLECTION), where('cityId', '==', cityId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Theatre));
};

export const subscribeToTheatres = (
    callback: (theatres: Theatre[]) => void,
    errorCallback?: (error: Error) => void
): Unsubscribe => {
    return onSnapshot(
        collection(db, COLLECTION),
        (snapshot) => {
            const theatres = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Theatre));
            callback(theatres);
        },
        (error) => {
            if (errorCallback) errorCallback(error);
        }
    );
};

export const addTheatre = async (theatre: Omit<Theatre, 'id'>): Promise<string> => {
    const docRef = await addDoc(collection(db, COLLECTION), theatre);
    return docRef.id;
};

export const updateTheatre = async (id: string, data: Partial<Theatre>): Promise<void> => {
    await updateDoc(doc(db, COLLECTION, id), data);
};

export const deleteTheatre = async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COLLECTION, id));
};
