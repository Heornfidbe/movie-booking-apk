import React, { useState } from 'react';
import {
    View,
    TextInput,
    Text,
    StyleSheet,
    ViewStyle,
    TextInputProps,
    TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { BorderRadius, Spacing } from '../constants/spacing';

interface AppInputProps extends TextInputProps {
    label?: string;
    error?: string;
    icon?: keyof typeof Ionicons.glyphMap;
    containerStyle?: ViewStyle;
}

export const AppInput: React.FC<AppInputProps> = React.memo(({
    label,
    error,
    icon,
    containerStyle,
    ...props
}) => {
    const inputRef = React.useRef<TextInput>(null);
    const [isFocused, setIsFocused] = useState(false);

    return (
        <View style={[styles.container, containerStyle]}>
            {label && <Text style={styles.label}>{label}</Text>}
            <TouchableOpacity
                activeOpacity={1}
                onPress={() => inputRef.current?.focus()}
                style={[
                    styles.inputWrapper,
                    isFocused && styles.inputFocused,
                    error ? styles.inputError : undefined,
                ]}
            >
                {icon && (
                    <Ionicons
                        name={icon}
                        size={20}
                        color={isFocused ? Colors.primary : Colors.textTertiary}
                        style={styles.icon}
                    />
                )}
                <TextInput
                    {...props}
                    ref={inputRef}
                    style={[styles.input, props.style]}
                    placeholderTextColor={Colors.textTertiary}
                    onFocus={(e) => {
                        setIsFocused(true);
                        props.onFocus?.(e);
                    }}
                    onBlur={(e) => {
                        setIsFocused(false);
                        props.onBlur?.(e);
                    }}
                />
            </TouchableOpacity>
            {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        marginBottom: Spacing.lg,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.inputBg,
        borderRadius: BorderRadius.lg,
        borderWidth: 1.5,
        borderColor: Colors.inputBorder,
        paddingHorizontal: Spacing.lg,
    },
    inputFocused: {
        borderColor: Colors.inputFocus,
        backgroundColor: '#FFF',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 2,
    },
    inputError: {
        borderColor: Colors.error,
    },
    icon: {
        marginRight: Spacing.sm,
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: Colors.textPrimary,
        paddingVertical: 14,
    },
    errorText: {
        fontSize: 12,
        color: Colors.error,
        marginTop: Spacing.xs,
        marginLeft: Spacing.xs,
    },
});
