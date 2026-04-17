import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '../store/useAuthStore';

import { RoleSelectionScreen } from '../screens/RoleSelectionScreen';
import { PassengerHomeScreen } from '../screens/PassengerHomeScreen';
import { LocationSearchScreen } from '../screens/LocationSearchScreen';
import { RideConfirmScreen } from '../screens/RideConfirmScreen';
import { RideTrackingScreen } from '../screens/RideTrackingScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { DriverHomeScreen } from '../screens/DriverHomeScreen';
import { DriverActiveRideScreen } from '../screens/DriverActiveRideScreen';
import { DriverEarningsScreen } from '../screens/DriverEarningsScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { OtpScreen } from '../screens/OtpScreen';

const Stack = createStackNavigator();

export const AppNavigator = () => {
  const { token, role } = useAuthStore();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!token ? (
          // Unauthenticated Flow
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="OtpVerification" component={OtpScreen} />
          </>
        ) : !role ? (
          // Authenticated but no role selected
          <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
        ) : role === 'passenger' ? (
          // Passenger Flow
          <>
            <Stack.Screen name="PassengerMap" component={PassengerHomeScreen} />
            <Stack.Screen 
              name="LocationSearch" 
              component={LocationSearchScreen} 
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen name="RideConfirm" component={RideConfirmScreen} />
            <Stack.Screen name="RideTracking" component={RideTrackingScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        ) : (
          // Driver Flow
          <>
            <Stack.Screen name="DriverHome" component={DriverHomeScreen} />
            <Stack.Screen name="DriverActiveRide" component={DriverActiveRideScreen} />
            <Stack.Screen name="DriverEarnings" component={DriverEarningsScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

