import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Switch,
    Platform,
    KeyboardAvoidingView,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';

import { GradientBackground } from '../../components/GradientBackground';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { uploadToCloudinary } from '../../services/cloudinary';
import { addMovie, updateMovie } from '../../services/movies';
import { Colors } from '../../constants/colors';
import { Spacing, BorderRadius } from '../../constants/spacing';
import { Movie } from '../../types';

const schema = yup.object({
    title: yup.string().required('Title is required'),
    description: yup.string().required('Description is required'),
    duration: yup.number().positive().required('Duration is required'),
    language: yup.string().required('Language is required'),
    releaseDate: yup.string().required('Release date is required'),
    genre: yup.string().required('Genre(s) required (comma-separated)'),
    rating: yup.number().min(0).max(10).required('Rating is required'),
});

export const AddEditMovieScreen: React.FC<{ navigation: any; route: any }> = ({
    navigation,
    route,
}) => {
    const movie: Movie | undefined = route.params?.movie;
    const isEdit = !!movie;

    const [posterUri, setPosterUri] = useState(movie?.posterUrl || '');
    const [bannerUri, setBannerUri] = useState(movie?.bannerUrl || '');
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isNewRelease, setIsNewRelease] = useState(movie?.isNewRelease || false);
    const [saving, setSaving] = useState(false);

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(schema),
        defaultValues: {
            title: movie?.title || '',
            description: movie?.description || '',
            duration: movie?.duration || 0,
            language: movie?.language || '',
            releaseDate: movie?.releaseDate || '',
            genre: movie?.genre?.join(', ') || '',
            rating: movie?.rating || 0,
        },
    });

    const pickImage = async (type: 'poster' | 'banner') => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: type === 'poster' ? [2, 3] : [16, 9],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setUploading(true);
            setUploadProgress(0);
            try {
                const { secure_url } = await uploadToCloudinary(
                    result.assets[0].uri,
                    (progress) => setUploadProgress(progress)
                );
                if (type === 'poster') setPosterUri(secure_url);
                else setBannerUri(secure_url);
                Toast.show({ type: 'success', text1: `${type} uploaded!` });
            } catch (err: any) {
                Toast.show({ type: 'error', text1: 'Upload failed', text2: err.message });
            } finally {
                setUploading(false);
            }
        }
    };

    const onSubmit = async (data: any) => {
        if (!posterUri) {
            Toast.show({ type: 'error', text1: 'Please upload a poster image' });
            return;
        }
        setSaving(true);
        try {
            const movieData = {
                title: data.title,
                description: data.description,
                duration: Number(data.duration),
                language: data.language,
                releaseDate: data.releaseDate,
                genre: data.genre.split(',').map((g: string) => g.trim()),
                rating: Number(data.rating),
                posterUrl: posterUri,
                bannerUrl: bannerUri || posterUri,
                isNewRelease,
            };

            if (isEdit && movie) {
                await updateMovie(movie.id, movieData);
                Toast.show({ type: 'success', text1: 'Movie updated!' });
            } else {
                await addMovie(movieData);
                Toast.show({ type: 'success', text1: 'Movie added!' });
            }
            navigation.goBack();
        } catch (err: any) {
            Toast.show({ type: 'error', text1: 'Save failed', text2: err.message });
        } finally {
            setSaving(false);
        }
    };

    return (
        <GradientBackground>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{isEdit ? 'Edit Movie' : 'Add Movie'}</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={10}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Image Uploads */}
                    <Text style={styles.sectionLabel}>Poster Image *</Text>
                    <TouchableOpacity
                        style={styles.imageUpload}
                        onPress={() => pickImage('poster')}
                        disabled={uploading}
                    >
                        {posterUri ? (
                            <Image source={{ uri: posterUri }} style={styles.previewImage} resizeMode="cover" />
                        ) : (
                            <View style={styles.uploadPlaceholder}>
                                <Ionicons name="image-outline" size={32} color={Colors.textTertiary} />
                                <Text style={styles.uploadText}>Tap to upload poster</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <Text style={styles.sectionLabel}>Banner Image (optional)</Text>
                    <TouchableOpacity
                        style={[styles.imageUpload, styles.bannerUpload]}
                        onPress={() => pickImage('banner')}
                        disabled={uploading}
                    >
                        {bannerUri ? (
                            <Image source={{ uri: bannerUri }} style={styles.bannerPreview} resizeMode="cover" />
                        ) : (
                            <View style={styles.uploadPlaceholder}>
                                <Ionicons name="image-outline" size={28} color={Colors.textTertiary} />
                                <Text style={styles.uploadText}>Tap to upload banner</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {uploading && (
                        <View style={styles.progressContainer}>
                            <View style={[styles.progressBar, { width: `${uploadProgress}%` }]} />
                            <Text style={styles.progressText}>{uploadProgress}%</Text>
                        </View>
                    )}

                    {/* Form Fields */}
                    <Animated.View entering={FadeInDown.delay(100)} style={styles.formCard}>
                        <Controller
                            control={control}
                            name="title"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput label="Title" placeholder="Movie title" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.title?.message} />
                            )}
                        />
                        <Controller
                            control={control}
                            name="description"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput label="Description" placeholder="Movie description" multiline numberOfLines={3} onChangeText={onChange} onBlur={onBlur} value={value} error={errors.description?.message} style={{ height: 80, textAlignVertical: 'top' }} />
                            )}
                        />
                        <View style={styles.row}>
                            <Controller
                                control={control}
                                name="duration"
                                render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Duration (min)" placeholder="120" keyboardType="number-pad" onChangeText={(t) => onChange(Number(t) || 0)} onBlur={onBlur} value={value ? String(value) : ''} error={errors.duration?.message} containerStyle={styles.halfInput} />
                                )}
                            />
                            <Controller
                                control={control}
                                name="rating"
                                render={({ field: { onChange, onBlur, value } }) => (
                                    <AppInput label="Rating (0-10)" placeholder="8.5" keyboardType="decimal-pad" onChangeText={(t) => onChange(Number(t) || 0)} onBlur={onBlur} value={value ? String(value) : ''} error={errors.rating?.message} containerStyle={styles.halfInput} />
                                )}
                            />
                        </View>
                        <Controller
                            control={control}
                            name="language"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput label="Language" placeholder="Hindi" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.language?.message} />
                            )}
                        />
                        <Controller
                            control={control}
                            name="genre"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput label="Genre(s)" placeholder="Action, Drama, Thriller" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.genre?.message} />
                            )}
                        />
                        <Controller
                            control={control}
                            name="releaseDate"
                            render={({ field: { onChange, onBlur, value } }) => (
                                <AppInput label="Release Date" placeholder="2025-03-15" onChangeText={onChange} onBlur={onBlur} value={value} error={errors.releaseDate?.message} />
                            )}
                        />

                        <View style={styles.switchRow}>
                            <Text style={styles.switchLabel}>New Release</Text>
                            <Switch
                                value={isNewRelease}
                                onValueChange={setIsNewRelease}
                                thumbColor={isNewRelease ? Colors.primary : '#CCC'}
                                trackColor={{ false: '#DDD', true: '#FFD5D8' }}
                            />
                        </View>
                    </Animated.View>

                    <AppButton
                        title={isEdit ? 'Update Movie' : 'Add Movie'}
                        onPress={handleSubmit(onSubmit)}
                        loading={saving}
                        size="lg"
                        style={styles.saveBtn}
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    content: {
        paddingHorizontal: Spacing.xl,
        paddingBottom: Spacing.huge,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
        marginTop: Spacing.lg,
    },
    imageUpload: {
        width: '100%',
        height: 180,
        borderRadius: BorderRadius.xl,
        borderWidth: 2,
        borderColor: Colors.border,
        borderStyle: 'dashed',
        overflow: 'hidden',
    },
    bannerUpload: {
        height: 120,
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    bannerPreview: {
        width: '100%',
        height: '100%',
    },
    uploadPlaceholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.borderLight,
    },
    uploadText: {
        fontSize: 13,
        color: Colors.textTertiary,
        marginTop: Spacing.sm,
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: Spacing.sm,
        gap: Spacing.sm,
    },
    progressBar: {
        height: 4,
        backgroundColor: Colors.primary,
        borderRadius: 2,
    },
    progressText: {
        fontSize: 12,
        color: Colors.textTertiary,
    },
    formCard: {
        backgroundColor: '#FFF',
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        marginTop: Spacing.xl,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    row: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    halfInput: {
        flex: 1,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: Spacing.sm,
    },
    switchLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    saveBtn: {
        marginTop: Spacing.xl,
    },
});
