import {
    collection,
    query,
    where,
    getDocs,
    doc,
    addDoc,
    updateDoc,
    onSnapshot,
    orderBy,
    serverTimestamp,
    Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Booking } from '../types';

const COLLECTION = 'bookings';

export const createBooking = async (
    booking: Omit<Booking, 'id'>
): Promise<string> => {
    // Remove undefined fields to avoid Firestore errors
    const cleanBooking = Object.fromEntries(
        Object.entries(booking).filter(([_, v]) => v !== undefined)
    );

    const docRef = await addDoc(collection(db, COLLECTION), {
        ...cleanBooking,
        bookingDate: serverTimestamp(),
    });
    return docRef.id;
};

export const fetchUserBookings = async (userId: string): Promise<Booking[]> => {
    const q = query(
        collection(db, COLLECTION),
        where('userId', '==', userId),
        orderBy('bookingDate', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
        const data = d.data();
        return {
            id: d.id,
            ...data,
            bookingDate: data.bookingDate?.toDate?.()?.toISOString?.() || data.bookingDate || '',
        } as Booking;
    });
};

export const subscribeToUserBookings = (
    userId: string,
    callback: (bookings: Booking[]) => void
): Unsubscribe => {
    const q = query(
        collection(db, COLLECTION),
        where('userId', '==', userId),
        orderBy('bookingDate', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
        const bookings = snapshot.docs.map((d) => {
            const data = d.data();
            return {
                id: d.id,
                ...data,
                bookingDate: data.bookingDate?.toDate?.()?.toISOString?.() || data.bookingDate || '',
            } as Booking;
        });
        callback(bookings);
    });
};

export const fetchAllBookings = async (): Promise<Booking[]> => {
    const q = query(collection(db, COLLECTION), orderBy('bookingDate', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
        const data = d.data();
        return {
            id: d.id,
            ...data,
            bookingDate: data.bookingDate?.toDate?.()?.toISOString?.() || data.bookingDate || '',
        } as Booking;
    });
};

export const cancelBooking = async (bookingId: string): Promise<void> => {
    await updateDoc(doc(db, COLLECTION, bookingId), {
        bookingStatus: 'cancelled',
    });
};
export const approveBooking = async (bookingId: string): Promise<void> => {
    await updateDoc(doc(db, COLLECTION, bookingId), {
        bookingStatus: 'confirmed',
    });
};
export const rejectBooking = async (bookingId: string): Promise<void> => {
    await updateDoc(doc(db, COLLECTION, bookingId), {
        bookingStatus: 'cancelled',
    });
};
