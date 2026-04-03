import React, { useEffect, useState, useMemo } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, ScrollView, Platform, KeyboardAvoidingView,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import Toast from 'react-native-toast-message';
import { format, addDays, parseISO } from 'date-fns';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { EmptyState } from '../../components/EmptyState';
import { subscribeToShowsByTheatre, addShow, updateShow, deleteShow } from '../../services/shows';
import { fetchMovies } from '../../services/movies';
import { fetchTheatres } from '../../services/theatres';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Show, Movie, Theatre } from '../../types';
import { SearchBar } from '../../components/SearchBar';

const schema = yup.object({
    date: yup.string().required('Date required (YYYY-MM-DD)'),
    time: yup.string().required('Time required (e.g. 10:30 AM)'),
    price: yup.number().positive().required('Price required'),
    screenNumber: yup.number().positive().required('Screen number required'),
    totalSeats: yup.number().positive().required('Total seats required'),
});

export const ManageShowsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const [shows, setShows] = useState<Show[]>([]);
    const [movies, setMovies] = useState<Movie[]>([]);
    const [theatres, setTheatres] = useState<Theatre[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingShow, setEditingShow] = useState<Show | null>(null);
    const [selectedMovieId, setSelectedMovieId] = useState('');
    const [selectedTheatreId, setSelectedTheatreId] = useState('');
    const [saving, setSaving] = useState(false);
    const [selectedTheatre, setSelectedTheatre] = useState<Theatre | null>(null);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [theatreSearchQuery, setTheatreSearchQuery] = useState('');
    const [showSearchQuery, setShowSearchQuery] = useState('');

    const { control, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: yupResolver(schema),
        defaultValues: { date: '', time: '', price: 0, screenNumber: 1, totalSeats: 50 },
    });

    useEffect(() => {
        fetchMovies().then(setMovies);
        fetchTheatres().then(setTheatres);
        setLoading(false);
    }, []);

    useEffect(() => {
        if (!selectedTheatre) {
            setShows([]);
            return;
        }

        setLoading(true);
        const unsub = subscribeToShowsByTheatre(selectedTheatre.id, (data) => {
            setShows(data);
            setLoading(false);
        });

        return unsub;
    }, [selectedTheatre]);

    const next10Days = useMemo(() => Array.from({ length: 11 }).map((_, i) => {
        const d = addDays(new Date(), i);
        return {
            full: format(d, 'yyyy-MM-dd'),
            day: format(d, 'dd'),
            month: format(d, 'MMM'),
            weekday: format(d, 'EEE'),
            isToday: i === 0
        };
    }), []);

    const openAdd = () => {
        setEditingShow(null);
        setSelectedMovieId(movies[0]?.id || '');
        setSelectedTheatreId(selectedTheatre?.id || theatres[0]?.id || '');
        reset({
            date: selectedDate || format(new Date(), 'yyyy-MM-dd'),
            time: '10:30 AM',
            price: 250,
            screenNumber: 1,
            totalSeats: 100
        });
        setShowModal(true);
    };

    const openEdit = (show: Show) => {
        setEditingShow(show);
        setSelectedMovieId(show.movieId);
        setSelectedTheatreId(show.theatreId);
        reset({ date: show.date, time: show.time, price: show.price, screenNumber: show.screenNumber, totalSeats: show.totalSeats });
        setShowModal(true);
    };

    const onSubmit = async (data: any) => {
        if (!selectedTheatreId) {
            Toast.show({ type: 'error', text1: 'Please select a theater' });
            return;
        }

        const theater = theatres.find(t => t.id === selectedTheatreId);
        if (!theater) return;

        setSaving(true);
        try {
            const showData = {
                movieId: selectedMovieId,
                theatreId: selectedTheatreId,
                cityId: theater.cityId,
                date: data.date,
                time: data.time,
                price: Number(data.price),
                screenNumber: Number(data.screenNumber),
                totalSeats: Number(data.totalSeats),
                bookedSeats: editingShow?.bookedSeats || [],
            };
            if (editingShow) {
                await updateShow(editingShow.id, showData);
                Toast.show({ type: 'success', text1: 'Show updated!' });
            } else {
                await addShow(showData);
                Toast.show({ type: 'success', text1: 'Show added!' });
            }
            setShowModal(false);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: 'Failed', text2: err.message });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (show: Show) => {
        Alert.alert('Delete Show', 'Delete this show?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    try { await deleteShow(show.id); Toast.show({ type: 'success', text1: 'Show deleted' }); } catch (err: any) { Toast.show({ type: 'error', text1: err.message }); }
                }
            },
        ]);
    };

    const getMovieTitle = (id: string) => movies.find((m) => m.id === id)?.title || id;

    const filteredShows = useMemo(() => {
        if (!selectedTheatre || !selectedDate) return [];
        return shows.filter(s =>
            s.theatreId === selectedTheatre.id &&
            s.date === selectedDate &&
            getMovieTitle(s.movieId).toLowerCase().includes(showSearchQuery.toLowerCase())
        );
    }, [shows, selectedTheatre, selectedDate, showSearchQuery, movies]);

    const filteredTheatres = useMemo(() => {
        return theatres.filter(t =>
            t.name.toLowerCase().includes(theatreSearchQuery.toLowerCase()) ||
            t.location.toLowerCase().includes(theatreSearchQuery.toLowerCase())
        );
    }, [theatres, theatreSearchQuery]);

    const handleBack = () => {
        if (selectedTheatre) {
            setSelectedTheatre(null);
            setSelectedDate(null);
        } else {
            navigation.goBack();
        }
    };

    const getHeaderTitle = () => {
        if (selectedTheatre) return selectedTheatre.name;
        return 'Select Theatre';
    };

    return (
        <GradientBackground>
            <View style={styles.header}>
                <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <View style={styles.titleContainer}>
                    <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
                    {selectedTheatre ? <Text style={styles.headerSubtitle}>{selectedTheatre.location}</Text> : null}
                </View>
                {selectedTheatre ? (
                    <TouchableOpacity onPress={openAdd} style={styles.addBtn}>
                        <Ionicons name="add" size={24} color="#FFF" />
                    </TouchableOpacity>
                ) : <View style={{ width: 40 }} />}
            </View>

            {!selectedTheatre ? (
                <>
                    <SearchBar
                        value={theatreSearchQuery}
                        onChangeText={setTheatreSearchQuery}
                        placeholder="Search theaters by name or location..."
                    />
                    <FlatList
                        data={filteredTheatres}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.list}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={<EmptyState icon="business-outline" title="No Theatres" message="Add theaters first" />}
                        renderItem={({ item, index }) => (
                            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
                                <TouchableOpacity
                                    style={styles.card}
                                    onPress={() => {
                                        setSelectedTheatre(item);
                                        setSelectedTheatreId(item.id);
                                        setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
                                    }}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.cardIcon}>
                                        <Ionicons name="business" size={24} color={Colors.primary} />
                                    </View>
                                    <View style={styles.cardInfo}>
                                        <Text style={styles.movieName}>{item.name}</Text>
                                        <Text style={styles.theatreInfo}>{item.location} • {item.screens} Screens</Text>
                                        <Text style={styles.showCount}>
                                            {shows.filter(s => s.theatreId === item.id).length} Active Shows
                                        </Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                                </TouchableOpacity>
                            </Animated.View>
                        )}
                    />
                </>
            ) : (
                <View style={{ flex: 1 }}>
                    <View style={styles.dateBar}>
                        <FlatList
                            horizontal
                            data={next10Days}
                            keyExtractor={(item) => item.full}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.dateListOuter}
                            renderItem={({ item }) => {
                                const isSelected = item.full === selectedDate;
                                return (
                                    <TouchableOpacity
                                        style={[styles.dateCardMini, isSelected && styles.dateCardActive]}
                                        onPress={() => setSelectedDate(item.full)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={[styles.dateWeekday, isSelected && styles.textWhite]}>{item.weekday}</Text>
                                        <Text style={[styles.dateDay, isSelected && styles.textWhite]}>{item.day}</Text>
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    </View>

                    <SearchBar
                        value={showSearchQuery}
                        onChangeText={setShowSearchQuery}
                        placeholder="Search shows by movie title..."
                    />

                    <FlatList
                        data={filteredShows}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.list}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={<EmptyState icon="time-outline" title="No Shows" message={`No shows for ${selectedDate ? format(parseISO(selectedDate), 'MMM dd') : 'this date'}`} />}
                        renderItem={({ item, index }) => (
                            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
                                <View style={styles.card}>
                                    <View style={styles.cardInfo}>
                                        <Text style={styles.movieName}>{getMovieTitle(item.movieId)}</Text>
                                        <Text style={styles.theatreInfo}>Screen {item.screenNumber} • {item.time}</Text>
                                        <Text style={styles.showInfo}>₹{item.price}</Text>
                                        <Text style={styles.seatInfo}>{item.bookedSeats?.length || 0}/{item.totalSeats} booked</Text>
                                    </View>
                                    <View style={styles.cardActions}>
                                        <TouchableOpacity onPress={() => openEdit(item)} style={styles.editBtn}>
                                            <Ionicons name="create-outline" size={18} color={Colors.info} />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
                                            <Ionicons name="trash-outline" size={18} color={Colors.error} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </Animated.View>
                        )}
                    />
                </View>
            )}

            <Modal visible={showModal} animationType="slide" transparent>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={{ flex: 1 }}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>{editingShow ? 'Edit Show' : 'Add Show'}</Text>
                                <TouchableOpacity onPress={() => setShowModal(false)}>
                                    <Ionicons name="close" size={24} color={Colors.textPrimary} />
                                </TouchableOpacity>
                            </View>
                            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
                                <Text style={styles.label}>Movie</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                                    {movies.map((m) => (
                                        <TouchableOpacity
                                            key={m.id}
                                            style={[styles.chip, selectedMovieId === m.id && styles.chipActive]}
                                            onPress={() => setSelectedMovieId(m.id)}
                                        >
                                            <Text style={[styles.chipText, selectedMovieId === m.id && styles.chipTextActive]} numberOfLines={1}>{m.title}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                                {!selectedTheatre ? (
                                    <View>
                                        <Text style={styles.label}>Theatre</Text>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                                            {theatres.map((t) => (
                                                <TouchableOpacity
                                                    key={t.id}
                                                    style={[styles.chip, selectedTheatreId === t.id && styles.chipActive]}
                                                    onPress={() => setSelectedTheatreId(t.id)}
                                                >
                                                    <Text style={[styles.chipText, selectedTheatreId === t.id && styles.chipTextActive]}>{t.name}</Text>
                                                </TouchableOpacity>
                                            ))}
                                        </ScrollView>
                                    </View>
                                ) : null}

                                <Controller control={control} name="date" render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Date (YYYY-MM-DD)" placeholder="2025-03-20" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.date?.message} />
                                )} />
                                <Controller control={control} name="time" render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Time" placeholder="10:30 AM" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.time?.message} />
                                )} />

                                <View style={styles.row}>
                                    <Controller control={control} name="price" render={({ field: { onChange, onBlur, value } }) => (
                                        <AppInput label="Price (₹)" placeholder="250" keyboardType="number-pad" onChangeText={(t) => onChange(Number(t) || 0)} onBlur={onBlur} value={value ? String(value) : ''} error={errors.price?.message} containerStyle={styles.halfInput} />
                                    )} />
                                    <Controller control={control} name="screenNumber" render={({ field: { onChange, onBlur, value } }) => (
                                        <AppInput label="Screen #" placeholder="1" keyboardType="number-pad" onChangeText={(t) => onChange(Number(t) || 0)} onBlur={onBlur} value={value ? String(value) : ''} error={errors.screenNumber?.message} containerStyle={styles.halfInput} />
                                    )} />
                                </View>

                                <Controller control={control} name="totalSeats" render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Total Seats" placeholder="50" keyboardType="number-pad" onChangeText={(t) => onChange(Number(t) || 0)} onBlur={onBlur} value={value ? String(value) : ''} error={errors.totalSeats?.message} />
                                )} />

                                <AppButton
                                    title={editingShow ? 'Update' : 'Add Show'}
                                    onPress={handleSubmit(onSubmit)}
                                    loading={saving}
                                    size="lg"
                                    style={{ marginTop: Spacing.lg, marginBottom: Spacing.huge }}
                                />
                            </ScrollView>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 60, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
    titleContainer: { flex: 1, marginLeft: Spacing.md },
    headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
    headerSubtitle: { fontSize: 12, fontWeight: '600', color: Colors.textTertiary, marginTop: 2 },
    addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.huge },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: BorderRadius.xl, padding: Spacing.lg, marginBottom: Spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
    cardInfo: { flex: 1 },
    movieName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
    theatreInfo: { fontSize: 12, color: Colors.textTertiary, marginTop: 2 },
    showInfo: { fontSize: 13, fontWeight: '600', color: Colors.primary, marginTop: 4 },
    seatInfo: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
    cardActions: { flexDirection: 'row', gap: Spacing.sm },
    editBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
    deleteBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF5F5', alignItems: 'center', justifyContent: 'center' },
    cardIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F0F9FF', alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md },
    showCount: { fontSize: 11, color: Colors.primary, fontWeight: '700', marginTop: 4 },
    modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: BorderRadius.xxl, borderTopRightRadius: BorderRadius.xxl, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.xl, borderBottomWidth: 1, borderBottomColor: Colors.border },
    modalTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
    modalBody: { padding: Spacing.xl },
    label: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.sm, marginTop: Spacing.md },
    chipScroll: { marginBottom: Spacing.md },
    chip: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: BorderRadius.full, backgroundColor: Colors.borderLight, marginRight: Spacing.sm },
    chipActive: { backgroundColor: Colors.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, maxWidth: 120 },
    chipTextActive: { color: '#FFF' },
    row: { flexDirection: 'row', gap: Spacing.md },
    halfInput: { flex: 1 },
    dateBar: {
        marginBottom: Spacing.lg,
        paddingHorizontal: Spacing.lg,
    },
    dateListOuter: {
        paddingVertical: Spacing.sm,
    },
    dateCardMini: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 50,
        height: 60,
        borderRadius: BorderRadius.lg,
        backgroundColor: '#FFF',
        marginRight: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.borderLight,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    dateCardActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    dateWeekday: {
        fontSize: 10,
        color: Colors.textTertiary,
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    dateDay: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginTop: 2,
    },
    textWhite: {
        color: '#FFF',
    },
});
