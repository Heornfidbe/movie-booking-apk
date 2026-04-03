import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';

import { HomeScreen } from '../screens/user/HomeScreen';
import { MovieDetailsScreen } from '../screens/user/MovieDetailsScreen';
import { TheaterBookingScreen } from '../screens/user/TheaterBookingScreen';
import { SeatSelectionScreen } from '../screens/user/SeatSelectionScreen';
import { PaymentScreen } from '../screens/user/PaymentScreen';
import { TicketConfirmationScreen } from '../screens/user/TicketConfirmationScreen';
import { MyBookingsScreen } from '../screens/user/MyBookingsScreen';
import { ExplorScreen } from '../screens/user/ExplorScreen';
import { Colors } from '../constants/colors';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const HomeStack = () => (
    <Stack.Navigator
        screenOptions={{
            headerShown: false,
            ...TransitionPresets.SlideFromRightIOS,
        }}
    >
        <Stack.Screen name="HomeMain" component={HomeScreen} />
        <Stack.Screen name="MovieDetails" component={MovieDetailsScreen} />
        <Stack.Screen name="TheaterBooking" component={TheaterBookingScreen} />
        <Stack.Screen name="SeatSelection" component={SeatSelectionScreen} />
        <Stack.Screen name="Payment" component={PaymentScreen} />
    </Stack.Navigator>
);

const AnimatedIcon = ({ name, focused, color }: { name: string; focused: boolean; color: string }) => {
    const scale = useSharedValue(1);

    React.useEffect(() => {
        scale.value = withSpring(focused ? 1.2 : 1, { damping: 12 });
    }, [focused]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    return (
        <Animated.View style={animatedStyle}>
            <Ionicons name={name as any} size={24} color={color} />
        </Animated.View>
    );
};

export const UserTabs = () => (
    <Tab.Navigator
        screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: Colors.primary,
            tabBarInactiveTintColor: Colors.textTertiary,
            tabBarStyle: {
                backgroundColor: '#FFF',
                borderTopWidth: 0,
                elevation: 10,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                height: 60,
                paddingBottom: 8,
                paddingTop: 4,
            },
            tabBarLabelStyle: {
                fontSize: 11,
                fontWeight: '600',
            },
        }}
    >
        <Tab.Screen
            name="Home"
            component={HomeStack}
            options={{
                tabBarIcon: ({ focused, color }) => (
                    <AnimatedIcon name={focused ? 'film' : 'film-outline'} focused={focused} color={color} />
                ),
            }}
        />
        <Tab.Screen
            name="Explor"
            component={ExplorScreen}
            options={{
                tabBarLabel: 'Explorer',
                tabBarIcon: ({ focused, color }) => (
                    <AnimatedIcon name={focused ? 'map' : 'map-outline'} focused={focused} color={color} />
                ),
            }}
        />
        <Tab.Screen
            name="MyBookings"
            component={MyBookingsScreen}
            options={{
                tabBarLabel: 'My Bookings',
                tabBarIcon: ({ focused, color }) => (
                    <AnimatedIcon name={focused ? 'ticket' : 'ticket-outline'} focused={focused} color={color} />
                ),
            }}
        />
    </Tab.Navigator>
);
