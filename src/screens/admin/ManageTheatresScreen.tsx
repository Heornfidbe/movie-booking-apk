import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    Modal,
    ScrollView,
    Platform,
    KeyboardAvoidingView,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { EmptyState } from '../../components/EmptyState';
import { subscribeToTheatres, addTheatre, updateTheatre, deleteTheatre } from '../../services/theatres';
import { fetchCities } from '../../services/cities';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Theatre, City } from '../../types';
import { SearchBar } from '../../components/SearchBar';
import { TheaterMap } from '../../components/TheaterMap';
import { db } from '../../services/firebase';
import { doc } from 'firebase/firestore';

const schema = yup.object({
    name: yup.string().required('Name is required'),
    location: yup.string().required('Location is required'),
    screens: yup.number().positive().required('Screens count required'),
});

export const ManageTheatresScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
    const [theatres, setTheatres] = useState<Theatre[]>([]);
    const [cities, setCities] = useState<City[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingTheatre, setEditingTheatre] = useState<Theatre | null>(null);
    const [selectedCityId, setSelectedCityId] = useState('');
    const [saving, setSaving] = useState(false);
    const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const { control, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: yupResolver(schema),
        defaultValues: { name: '', location: '', screens: 1 },
    });

    useEffect(() => {
        fetchCities().then(setCities);
        const unsub = subscribeToTheatres((data) => {
            setTheatres(data);
            setLoading(false);
        });
        return unsub;
    }, []);

    const openAdd = () => {
        setEditingTheatre(null);
        setSelectedCityId(cities[0]?.id || '');
        reset({ name: '', location: '', screens: 1 });
        setCoords({ lat: 19.0760, lng: 72.8777 }); // Default to Mumbai
        setShowModal(true);
    };

    const openEdit = (theatre: Theatre) => {
        setEditingTheatre(theatre);
        setSelectedCityId(theatre.cityId);
        reset({ name: theatre.name, location: theatre.location, screens: theatre.screens });
        setCoords(theatre.latitude ? { lat: theatre.latitude, lng: theatre.longitude! } : { lat: 19.0760, lng: 72.8777 });
        setShowModal(true);
    };

    const onSubmit = async (data: any) => {
        setSaving(true);
        try {
            const theatreData = {
                name: data.name,
                location: data.location,
                screens: Number(data.screens),
                cityId: selectedCityId,
                latitude: coords?.lat,
                longitude: coords?.lng
            };
            if (editingTheatre) {
                await updateTheatre(editingTheatre.id, theatreData);
                Toast.show({ type: 'success', text1: 'Theatre updated!' });
            } else {
                await addTheatre(theatreData);
                Toast.show({ type: 'success', text1: 'Theatre added!' });
            }
            setShowModal(false);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: 'Failed', text2: err.message });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (theatre: Theatre) => {
        Alert.alert('Delete Theatre', `Delete "${theatre.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await deleteTheatre(theatre.id);
                        Toast.show({ type: 'success', text1: 'Theatre deleted' });
                    } catch (err: any) {
                        Toast.show({ type: 'error', text1: 'Failed', text2: err.message });
                    }
                },
            },
        ]);
    };

    const getCityName = (cityId: string) => cities.find((c) => c.id === cityId)?.name || cityId;

    const filteredTheatres = useMemo(() => {
        return theatres.filter(t =>
            t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            getCityName(t.cityId).toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [theatres, searchQuery, cities]);


    return (
        <GradientBackground>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Manage Theatres</Text>
                <TouchableOpacity onPress={openAdd} style={styles.addBtn}>
                    <Ionicons name="add" size={24} color="#FFF" />
                </TouchableOpacity>
            </View>

            <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search theatres by name or city..."
            />

            <FlatList
                data={filteredTheatres}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={<EmptyState icon="business-outline" title="No Theatres" message="Add your first theatre" />}
                renderItem={({ item, index }) => (
                    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
                        <View style={styles.card}>
                            <View style={styles.cardInfo}>
                                <Text style={styles.name}>{item.name}</Text>
                                <Text style={styles.location}>{item.location}</Text>
                                <Text style={styles.meta}>{getCityName(item.cityId)} • {item.screens} Screen{item.screens > 1 ? 's' : ''}</Text>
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

            {/* Add/Edit Modal */}
            <Modal visible={showModal} animationType="slide" transparent>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={{ flex: 1 }}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>{editingTheatre ? 'Edit Theatre' : 'Add Theatre'}</Text>
                                <TouchableOpacity onPress={() => setShowModal(false)}>
                                    <Ionicons name="close" size={24} color={Colors.textPrimary} />
                                </TouchableOpacity>
                            </View>
                            <ScrollView style={styles.modalBody}>
                                <Controller control={control} name="name" render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Name" placeholder="Theatre name" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.name?.message} />
                                )} />
                                <Controller control={control} name="location" render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Location" placeholder="Address" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.location?.message} />
                                )} />
                                <Controller control={control} name="screens" render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Screens" placeholder="3" keyboardType="number-pad" onChangeText={(t) => onChange(Number(t) || 0)} onBlur={onBlur} value={value ? String(value) : ''} error={errors.screens?.message} />
                                )} />

                                <Text style={styles.label}>City</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cityScroll}>
                                    {cities.map((city) => (
                                        <TouchableOpacity
                                            key={city.id}
                                            style={[styles.cityChip, selectedCityId === city.id && styles.cityChipActive]}
                                            onPress={() => setSelectedCityId(city.id)}
                                        >
                                            <Text style={[styles.cityChipText, selectedCityId === city.id && styles.cityChipTextActive]}>
                                                {city.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                                <Text style={[styles.label, { marginTop: Spacing.md }]}>Pinpoint Location</Text>
                                <TheaterMap
                                    pickMode
                                    initialLocation={coords ? { latitude: coords.lat, longitude: coords.lng } : undefined}
                                    onLocationPick={(lat, lng) => setCoords({ lat, lng })}
                                    height={200}
                                />
                                {coords && (
                                    <Text style={styles.coords}>
                                        Lat: {coords.lat.toFixed(6)}, Lng: {coords.lng.toFixed(6)}
                                    </Text>
                                )}

                                <AppButton
                                    title={editingTheatre ? 'Update' : 'Add'}
                                    onPress={handleSubmit(onSubmit)}
                                    loading={saving}
                                    size="lg"
                                    style={{ marginTop: Spacing.xl }}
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
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
    addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.huge },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: BorderRadius.xl, padding: Spacing.lg, marginBottom: Spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
    cardInfo: { flex: 1 },
    name: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
    location: { fontSize: 12, color: Colors.textTertiary, marginTop: 2 },
    meta: { fontSize: 11, color: Colors.textSecondary, marginTop: 4 },
    cardActions: { flexDirection: 'row', gap: Spacing.sm },
    editBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
    deleteBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF5F5', alignItems: 'center', justifyContent: 'center' },
    modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: BorderRadius.xxl, borderTopRightRadius: BorderRadius.xxl, maxHeight: '80%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.xl, borderBottomWidth: 1, borderBottomColor: Colors.border },
    modalTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
    modalBody: { padding: Spacing.xl, paddingBottom: Spacing.huge },
    label: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.sm },
    cityScroll: { marginBottom: Spacing.md },
    cityChip: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: BorderRadius.full, backgroundColor: Colors.borderLight, marginRight: Spacing.sm },
    cityChipActive: { backgroundColor: Colors.primary },
    cityChipText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
    cityChipTextActive: { color: '#FFF' },
    coords: {
        fontSize: 12,
        color: Colors.textTertiary,
        textAlign: 'center',
        marginTop: -Spacing.sm,
        marginBottom: Spacing.sm,
    },
});
