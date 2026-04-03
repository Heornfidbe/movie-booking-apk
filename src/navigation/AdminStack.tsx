import React from 'react';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';

import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { ManageMoviesScreen } from '../screens/admin/ManageMoviesScreen';
import { AddEditMovieScreen } from '../screens/admin/AddEditMovieScreen';
import { ManageTheatresScreen } from '../screens/admin/ManageTheatresScreen';
import { ManageShowsScreen } from '../screens/admin/ManageShowsScreen';
import { AdminBookingsScreen } from '../screens/admin/AdminBookingsScreen';

const Stack = createStackNavigator();

export const AdminStack = () => (
    <Stack.Navigator
        screenOptions={{
            headerShown: false,
            ...TransitionPresets.SlideFromRightIOS,
        }}
    >
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <Stack.Screen name="ManageMovies" component={ManageMoviesScreen} />
        <Stack.Screen name="AddEditMovie" component={AddEditMovieScreen} />
        <Stack.Screen name="ManageTheatres" component={ManageTheatresScreen} />
        <Stack.Screen name="ManageShows" component={ManageShowsScreen} />
        <Stack.Screen name="AdminBookings" component={AdminBookingsScreen} />
    </Stack.Navigator>
);
