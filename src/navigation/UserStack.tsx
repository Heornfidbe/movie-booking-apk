import React from 'react';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import { UserTabs } from './UserTabs';
import { TicketConfirmationScreen } from '../screens/user/TicketConfirmationScreen';

const Stack = createStackNavigator();

export const UserStack = () => {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
                ...TransitionPresets.SlideFromRightIOS,
            }}
        >
            <Stack.Screen name="UserTabs" component={UserTabs} />
            <Stack.Screen name="TicketConfirmation" component={TicketConfirmationScreen} />
        </Stack.Navigator>
    );
};
