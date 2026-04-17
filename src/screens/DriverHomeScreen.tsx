import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Animated, Vibration, PermissionsAndroid } from 'react-native';
import * as MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Text, Surface, Button, Switch, Icon, Divider, useTheme, Avatar, Badge } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { socketService } from '../services/socket';
import { useAuthStore } from '../store/useAuthStore';
import { useRideStore } from '../store/useRideStore';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const OSM_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: 'raster' as const,
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: 'osm',
      type: 'raster' as const,
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

// Akola center fallback
const DEFAULT_LOCATION: [number, number] = [77.0050, 20.7035];

export const DriverHomeScreen = ({ navigation }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { resetRide } = useRideStore();
  const [location, setLocation] = useState<[number, number]>(DEFAULT_LOCATION);
  const [isOnline, setIsOnline] = useState(false);
  const [incomingRide, setIncomingRide] = useState<any | null>(null);
  const [countdown, setCountdown] = useState(15);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;
  const cameraRef = useRef<any>(null);

  // Today's stats
  const todayStats = { rides: 8, earnings: 1240, hours: 5.5 };

  useEffect(() => {
    const requestPerms = async () => {
      try {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      } catch (err) { console.warn(err); }
    };
    requestPerms();

    if (user?.id) {
      socketService.connect();
      resetRide();
      
      // Listen for ride requests
      socketService.onRideRequested((data) => {
        setIncomingRide(data);
        setCountdown(15);
        Vibration.vibrate([0, 500, 200, 500]);
      });
      
      // Listen for cancelation
      socketService.onRideCancelled(() => {
        setIncomingRide(null);
      });
    }
    
    return () => {
      // socketService.disconnect();
    };
  }, [user?.id]);

  useEffect(() => {
    if (isOnline && user?.id) {
      // Broadcast actual location periodically
      const interval = setInterval(() => {
        socketService.updateDriverLocation(user.id, location[0], location[1]);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [isOnline, user?.id, location]);

  // Countdown for ride request
  useEffect(() => {
    if (incomingRide && countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
    if (incomingRide && countdown === 0) {
      setIncomingRide(null);
    }
  }, [incomingRide, countdown]);

  // Pulse animation when online
  useEffect(() => {
    if (isOnline) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
        ])
      );
      anim.start();
      return () => anim.stop();
    } else {
      pulseAnim.setValue(0);
    }
  }, [isOnline, pulseAnim]);

  // Slide animation for ride request
  useEffect(() => {
    if (incomingRide) {
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }).start();
    } else {
      slideAnim.setValue(300);
    }
  }, [incomingRide, slideAnim]);

  const handleAcceptRide = () => {
    if (incomingRide && user?.id) {
      socketService.acceptRide({
        rideId: incomingRide.rideId,
        driverId: user.id,
        driverName: user.name || user.phone,
        driverRating: 4.9,
        driverVehicle: user.vehicle || {
          brand: 'Bajaj',
          model: 'RE Compact',
          color: 'Yellow-Black',
          plateNumber: 'MH 30 AB 4521',
        },
      });
      
      navigation.navigate('DriverActiveRide', {
        ride: incomingRide,
      });
      setIncomingRide(null);
    }
  };

  const handleDeclineRide = () => {
    if (incomingRide && user?.id) {
      socketService.declineRide(incomingRide.rideId, user.id);
      setIncomingRide(null);
    }
  };

  const toggleOnline = () => {
    if (!user?.id) return;
    const newStatus = !isOnline;
    setIsOnline(newStatus);
    
    if (newStatus) {
      socketService.driverGoOnline(user.id, location[0], location[1]);
      // Snap to current location when going online
      cameraRef.current?.setCamera({
        centerCoordinate: location,
        zoomLevel: 16,
        animationDuration: 1000,
      });
    } else {
      socketService.driverGoOffline(user.id);
    }
  };

  const handleLocationUpdate = (loc: any) => {
    if (loc?.coords) {
      setLocation([loc.coords.longitude, loc.coords.latitude]);
    }
  };

  const pulseOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Map */}
      <MapLibreGL.MapView
        style={StyleSheet.absoluteFill}
        mapStyle={JSON.stringify(OSM_STYLE)}
        logoEnabled={false}
        attributionEnabled={false}
      >
        <MapLibreGL.Camera
          ref={cameraRef}
          centerCoordinate={location}
          zoomLevel={15}
          animationMode="flyTo"
          animationDuration={1000}
        />
        
        {/* Natively handles Android/iOS permissions internally when showsUserLocation is used */}
        <MapLibreGL.UserLocation 
          visible={true}
          animated={false}
          onUpdate={handleLocationUpdate}
          showsUserHeadingIndicator={true}
        />

        <MapLibreGL.MarkerView id="driver-location" coordinate={location}>
          <View style={styles.driverMarkerOuter}>
            <View style={[styles.driverMarkerInner, { backgroundColor: isOnline ? theme.colors.tertiary : theme.colors.onSurfaceVariant }]}>
              <Icon source="steering" size={24} color="#fff" />
            </View>
          </View>
        </MapLibreGL.MarkerView>

        {/* Show pickup marker for incoming ride */}
        {incomingRide && (
          <MapLibreGL.MarkerView id="ride-pickup" coordinate={incomingRide.pickup.coords}>
            <View style={styles.pickupPulse}>
              <View style={[styles.pickupDot, { backgroundColor: theme.colors.secondary }]} />
            </View>
          </MapLibreGL.MarkerView>
        )}
      </MapLibreGL.MapView>

      {/* Top Bar */}
      <View style={[styles.topBar, { top: (insets.top || 16) + 4 }]}>
        <Surface style={styles.topBarSurface} elevation={3}>
          <IconButton
            icon="menu"
            size={22}
            onPress={() => navigation.navigate('Profile')}
            iconColor={theme.colors.onSurface}
          />
          <View style={styles.topBarCenter}>
            <Animated.View style={[styles.onlineDot, { backgroundColor: isOnline ? theme.colors.tertiary : theme.colors.outlineVariant, opacity: isOnline ? pulseOpacity : 1 }]} />
            <Text variant="titleSmall" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
          <IconButton
            icon="bell-outline"
            size={22}
            onPress={() => {}}
            iconColor={theme.colors.onSurface}
          />
        </Surface>
      </View>

      {/* Bottom Panel - Status */}
      {!incomingRide && (
        <View style={[styles.bottomPanel, { paddingBottom: (insets.bottom || 16) + 8, backgroundColor: theme.colors.background }]}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.colors.outlineVariant }]} />

          {/* Today's Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text variant="headlineSmall" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>
                {todayStats.rides}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Rides</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.colors.outline }]} />
            <View style={styles.statItem}>
              <Text variant="headlineSmall" style={{ color: theme.colors.tertiary, fontWeight: '800' }}>
                ₹{todayStats.earnings}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Earned</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.colors.outline }]} />
            <View style={styles.statItem}>
              <Text variant="headlineSmall" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>
                {todayStats.hours}h
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Online</Text>
            </View>
          </View>

          <Divider style={{ marginVertical: appStyles.spacing.sm }} />

          {/* Go Online/Offline Toggle */}
          <Button
            mode="contained"
            onPress={toggleOnline}
            contentStyle={styles.toggleBtnContent}
            labelStyle={styles.toggleBtnLabel}
            style={[styles.toggleBtn, { borderRadius: theme.roundness }]}
            buttonColor={isOnline ? theme.colors.error : theme.colors.tertiary}
            textColor="#fff"
            icon={isOnline ? 'power-off' : 'power'}
          >
            {isOnline ? 'Go Offline' : 'Go Online'}
          </Button>

          {isOnline && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: appStyles.spacing.sm }}>
              Waiting for ride requests in Akola...
            </Text>
          )}
        </View>
      )}

      {/* Incoming Ride Request Overlay */}
      {incomingRide && (
        <Animated.View style={[styles.rideRequestPanel, { transform: [{ translateY: slideAnim }], paddingBottom: (insets.bottom || 16) + 8, backgroundColor: theme.colors.background }]}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.colors.outlineVariant }]} />

          {/* Countdown */}
          <View style={styles.countdownRow}>
            <View style={[styles.countdownCircle, { borderColor: countdown > 5 ? theme.colors.tertiary : theme.colors.error }]}>
              <Text variant="headlineSmall" style={{ color: countdown > 5 ? theme.colors.tertiary : theme.colors.error, fontWeight: '800' }}>
                {countdown}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
                New Ride Request!
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {incomingRide.vehicleType === 'bike' ? '🏍️ Bike Ride' : incomingRide.vehicleType === 'auto' ? '🛺 Auto Ride' : '🚗 Cab Ride'}
              </Text>
            </View>
            <Surface style={[styles.fareBadge, { backgroundColor: theme.colors.secondaryContainer }]} elevation={0}>
              <Text variant="titleLarge" style={{ color: theme.colors.onSecondaryContainer, fontWeight: '800' }}>
                ₹{incomingRide.fare}
              </Text>
            </Surface>
          </View>

          {/* Passenger Info */}
          <View style={styles.passengerRow}>
            <Avatar.Icon size={40} icon="account" style={{ backgroundColor: theme.colors.primaryContainer }} color={theme.colors.primary} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>
                {incomingRide.passengerName}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon source="star" size={12} color={theme.colors.secondary} />
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>{incomingRide.rating}</Text>
              </View>
            </View>
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{incomingRide.distance}</Text>
          </View>

          {/* Route */}
          <View style={styles.routeInfo}>
            <View style={styles.routeRow}>
              <View style={[styles.routeDotGreen, { backgroundColor: theme.colors.tertiary }]} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, flex: 1 }} numberOfLines={1}>
                {incomingRide.pickup.name}
              </Text>
            </View>
            <View style={styles.routeConnector}>
              <View style={[styles.routeLine, { borderColor: theme.colors.outline }]} />
            </View>
            <View style={styles.routeRow}>
              <View style={[styles.routeDotBlack, { backgroundColor: theme.colors.primary }]} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, flex: 1 }} numberOfLines={1}>
                {incomingRide.dropoff.name}
              </Text>
            </View>
          </View>

          {/* Accept / Decline Buttons */}
          <View style={styles.actionRow}>
            <Button
              mode="outlined"
              onPress={handleDeclineRide}
              style={[styles.declineBtn, { borderColor: theme.colors.error, borderRadius: theme.roundness }]}
              textColor={theme.colors.error}
              icon="close"
            >
              Decline
            </Button>
            <Button
              mode="contained"
              onPress={handleAcceptRide}
              contentStyle={styles.acceptBtnContent}
              labelStyle={styles.acceptBtnLabel}
              style={[styles.acceptBtn, { borderRadius: theme.roundness }]}
              buttonColor={theme.colors.tertiary}
              textColor="#fff"
              icon="check"
            >
              Accept
            </Button>
          </View>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  driverMarkerOuter: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'rgba(52,199,89,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  driverMarkerInner: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#fff',
  },
  pickupPulse: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,204,0,0.3)',
    justifyContent: 'center', alignItems: 'center',
  },
  pickupDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: '#fff' },
  topBar: {
    position: 'absolute', left: appStyles.spacing.md, right: appStyles.spacing.md, zIndex: 10,
  },
  topBarSurface: {
    borderRadius: 16, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 4, height: 52, overflow: 'hidden',
  },
  topBarCenter: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
  },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
  bottomPanel: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: appStyles.spacing.md, paddingTop: appStyles.spacing.sm,
    ...appStyles.shadows.heavy,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: appStyles.spacing.md,
  },
  statsRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    paddingVertical: appStyles.spacing.sm,
  },
  statItem: { alignItems: 'center', flex: 1 },
  statDivider: { width: 1, height: 32 },
  toggleBtn: {},
  toggleBtnContent: { height: 56 },
  toggleBtnLabel: { fontSize: 16, fontWeight: '700' },
  rideRequestPanel: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: appStyles.spacing.md, paddingTop: appStyles.spacing.sm,
    ...appStyles.shadows.heavy,
  },
  countdownRow: {
    flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md,
    marginBottom: appStyles.spacing.md,
  },
  countdownCircle: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 3, justifyContent: 'center', alignItems: 'center',
  },
  fareBadge: {
    borderRadius: 12, paddingHorizontal: appStyles.spacing.md, paddingVertical: appStyles.spacing.sm,
  },
  passengerRow: {
    flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md,
    marginBottom: appStyles.spacing.md,
  },
  routeInfo: { paddingVertical: appStyles.spacing.sm },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md },
  routeDotGreen: { width: 10, height: 10, borderRadius: 5 },
  routeDotBlack: { width: 10, height: 10, borderRadius: 2 },
  routeConnector: { paddingLeft: 4, height: 18, justifyContent: 'center' },
  routeLine: { width: 0, height: 14, borderLeftWidth: 2, borderStyle: 'dashed' },
  actionRow: {
    flexDirection: 'row', gap: appStyles.spacing.md, marginTop: appStyles.spacing.md,
  },
  declineBtn: { flex: 1, borderWidth: 2 },
  acceptBtn: { flex: 2 },
  acceptBtnContent: { height: 52 },
  acceptBtnLabel: { fontSize: 16, fontWeight: '700' },
});
