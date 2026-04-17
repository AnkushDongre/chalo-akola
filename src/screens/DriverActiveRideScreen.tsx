import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Animated } from 'react-native';
import * as MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Surface, Button, Icon, IconButton, Divider, useTheme, Avatar } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { socketService } from '../services/socket';
import { useAuthStore } from '../store/useAuthStore';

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
  layers: [{ id: 'osm', type: 'raster' as const, source: 'osm', minzoom: 0, maxzoom: 19 }],
};

type RidePhase = 'toPickup' | 'arrived' | 'riding' | 'completed';

export const DriverActiveRideScreen = ({ navigation, route }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { ride } = route.params || {};
  const [phase, setPhase] = useState<RidePhase>('toPickup');
  const [driverCoords, setDriverCoords] = useState<[number, number]>([77.0050, 20.7035]);

  const pickupCoords: [number, number] = ride?.pickup?.coords || [77.0082, 20.7002];
  const dropoffCoords: [number, number] = ride?.dropoff?.coords || [77.0170, 20.7050];

  useEffect(() => {
    if (user?.id) {
      socketService.onRideCancelled(() => {
        navigation.navigate('DriverHome');
      });
    }
  }, [user?.id]);

  // Broadcast location when it changes
  useEffect(() => {
    if (user?.id && ride?.rideId) {
      socketService.updateDriverLocation(user.id, driverCoords[0], driverCoords[1]);
    }
  }, [driverCoords, user?.id]);

  // Simulate driver movement
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    if (phase === 'toPickup') {
      timers.push(setTimeout(() => {
        setDriverCoords([
          (driverCoords[0] + pickupCoords[0]) / 2,
          (driverCoords[1] + pickupCoords[1]) / 2,
        ]);
      }, 2000));
      timers.push(setTimeout(() => {
        setDriverCoords(pickupCoords);
      }, 4000));
    }

    return () => timers.forEach(clearTimeout);
  }, [phase]);

  const routeLine = {
    type: 'Feature' as const,
    geometry: {
      type: 'LineString' as const,
      coordinates: phase === 'riding' || phase === 'completed'
        ? [pickupCoords, dropoffCoords]
        : [driverCoords, pickupCoords],
    },
    properties: {},
  };

  const getCameraCenter = (): [number, number] => {
    switch (phase) {
      case 'toPickup': return [(driverCoords[0] + pickupCoords[0]) / 2, (driverCoords[1] + pickupCoords[1]) / 2];
      case 'arrived': return pickupCoords;
      case 'riding': return [(pickupCoords[0] + dropoffCoords[0]) / 2, (pickupCoords[1] + dropoffCoords[1]) / 2];
      case 'completed': return dropoffCoords;
    }
  };

  const getPhaseInfo = () => {
    switch (phase) {
      case 'toPickup': return { title: 'Navigate to Pickup', subtitle: `Heading to ${ride?.pickup?.name || 'pickup'}`, color: '#FF9500', icon: 'navigation' };
      case 'arrived': return { title: 'Arrived at Pickup', subtitle: 'Waiting for passenger', color: theme.colors.secondary, icon: 'map-marker-check' };
      case 'riding': return { title: 'Trip in Progress', subtitle: `Heading to ${ride?.dropoff?.name || 'destination'}`, color: theme.colors.tertiary, icon: 'car-side' };
      case 'completed': return { title: 'Trip Completed!', subtitle: 'Collect fare from passenger', color: theme.colors.primary, icon: 'check-circle' };
    }
  };

  const handleNextPhase = () => {
    if (!ride?.rideId) return;

    switch (phase) {
      case 'toPickup':
        setPhase('arrived');
        socketService.updateRideStatus(ride.rideId, 'arrived');
        break;
      case 'arrived':
        setPhase('riding');
        setDriverCoords(pickupCoords);
        socketService.updateRideStatus(ride.rideId, 'in_progress');
        break;
      case 'riding':
        setPhase('completed');
        setDriverCoords(dropoffCoords);
        socketService.updateRideStatus(ride.rideId, 'completed');
        break;
      case 'completed':
        navigation.navigate('DriverHome');
        break;
    }
  };

  const getActionButton = () => {
    switch (phase) {
      case 'toPickup': return { label: "I've Arrived", color: '#FF9500' };
      case 'arrived': return { label: 'Start Trip', color: theme.colors.tertiary };
      case 'riding': return { label: 'Complete Trip', color: theme.colors.primary };
      case 'completed': return { label: 'Collect ₹' + (ride?.fare || 60) + ' · Done', color: theme.colors.tertiary };
    }
  };

  const phaseInfo = getPhaseInfo();
  const actionBtn = getActionButton();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Map */}
      <View style={styles.mapContainer}>
        <MapLibreGL.MapView
          style={StyleSheet.absoluteFill}
          mapStyle={JSON.stringify(OSM_STYLE)}
          logoEnabled={false}
          attributionEnabled={false}
        >
          <MapLibreGL.Camera
            centerCoordinate={getCameraCenter()}
            zoomLevel={14}
            animationMode="flyTo"
            animationDuration={1000}
          />

          {/* Route line */}
          <MapLibreGL.ShapeSource id="route" shape={routeLine}>
            <MapLibreGL.LineLayer
              id="route-layer"
              style={{ lineColor: phaseInfo.color, lineWidth: 4, lineDasharray: [2, 2], lineCap: 'round' }}
            />
          </MapLibreGL.ShapeSource>

          {/* Driver */}
          <MapLibreGL.MarkerView id="driver" coordinate={driverCoords}>
            <View style={[styles.driverMarker, { backgroundColor: theme.colors.tertiary }]}>
              <Icon source="steering" size={16} color="#fff" />
            </View>
          </MapLibreGL.MarkerView>

          {/* Pickup */}
          <MapLibreGL.MarkerView id="pickup" coordinate={pickupCoords}>
            <View style={styles.greenDotOuter}>
              <View style={[styles.greenDot, { backgroundColor: theme.colors.tertiary }]} />
            </View>
          </MapLibreGL.MarkerView>

          {/* Dropoff (show when riding) */}
          {(phase === 'riding' || phase === 'completed') && (
            <MapLibreGL.MarkerView id="dropoff" coordinate={dropoffCoords}>
              <View style={styles.blackSqOuter}>
                <View style={[styles.blackSq, { backgroundColor: theme.colors.primary }]} />
              </View>
            </MapLibreGL.MarkerView>
          )}
        </MapLibreGL.MapView>

        {/* Back button (only toPickup) */}
        {phase === 'toPickup' && (
          <View style={[styles.backContainer, { top: (insets.top || 16) + 4 }]}>
            <Surface style={styles.backSurface} elevation={3}>
              <IconButton icon="arrow-left" size={22} onPress={() => navigation.goBack()} iconColor={theme.colors.onSurface} />
            </Surface>
          </View>
        )}
      </View>

      {/* Bottom Panel */}
      <View style={[styles.bottomPanel, { backgroundColor: theme.colors.background, paddingBottom: (insets.bottom || 16) + 8 }]}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.outlineVariant }]} />

        {/* Phase indicator */}
        <View style={styles.phaseRow}>
          <View style={[styles.phaseDot, { backgroundColor: phaseInfo.color }]} />
          <View style={{ flex: 1 }}>
            <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
              {phaseInfo.title}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {phaseInfo.subtitle}
            </Text>
          </View>
          <Icon source={phaseInfo.icon} size={28} color={phaseInfo.color} />
        </View>

        <Divider style={{ marginVertical: appStyles.spacing.sm }} />

        {/* Passenger card */}
        <View style={styles.passengerCard}>
          <Avatar.Icon size={44} icon="account" style={{ backgroundColor: theme.colors.primaryContainer }} color={theme.colors.primary} />
          <View style={{ flex: 1 }}>
            <Text variant="titleSmall" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
              {ride?.passengerName || 'Passenger'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon source="star" size={12} color={theme.colors.secondary} />
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>{ride?.rating || 4.5}</Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}> · {ride?.vehicleType === 'bike' ? '🏍️ Bike' : ride?.vehicleType === 'auto' ? '🛺 Auto' : '🚗 Cab'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <IconButton icon="phone" size={18} mode="contained" containerColor={theme.colors.tertiaryContainer} iconColor={theme.colors.tertiary} onPress={() => {}} />
            <IconButton icon="navigation-variant" size={18} mode="contained" containerColor={theme.colors.secondaryContainer} iconColor={theme.colors.secondary} onPress={() => {}} />
          </View>
        </View>

        {/* Route info */}
        <View style={styles.routeInfo}>
          <View style={styles.routeRow}>
            <View style={[styles.routeDotGreen, { backgroundColor: theme.colors.tertiary }]} />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurface, flex: 1 }}>{ride?.pickup?.name || 'Pickup'}</Text>
          </View>
          <View style={styles.routeConnector}>
            <View style={[styles.routeLineSmall, { borderColor: theme.colors.outline }]} />
          </View>
          <View style={styles.routeRow}>
            <View style={[styles.routeDotBlack, { backgroundColor: theme.colors.primary }]} />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurface, flex: 1 }}>{ride?.dropoff?.name || 'Dropoff'}</Text>
            <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>₹{ride?.fare || 60}</Text>
          </View>
        </View>

        {/* Action Button */}
        <Button
          mode="contained"
          onPress={handleNextPhase}
          contentStyle={styles.actionBtnContent}
          labelStyle={styles.actionBtnLabel}
          style={[styles.actionBtn, { borderRadius: theme.roundness }]}
          buttonColor={actionBtn.color}
          textColor="#fff"
          icon={phase === 'completed' ? 'currency-inr' : 'arrow-right'}
        >
          {actionBtn.label}
        </Button>

        {/* Phase progress dots */}
        <View style={styles.progressDots}>
          {(['toPickup', 'arrived', 'riding', 'completed'] as RidePhase[]).map((p, i) => (
            <View
              key={p}
              style={[
                styles.progressDot,
                {
                  backgroundColor:
                    (['toPickup', 'arrived', 'riding', 'completed'] as RidePhase[]).indexOf(phase) >= i
                      ? theme.colors.primary
                      : theme.colors.outlineVariant,
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapContainer: { height: SCREEN_HEIGHT * 0.45, width: '100%' },
  backContainer: { position: 'absolute', left: 16, zIndex: 10 },
  backSurface: { borderRadius: 9999, overflow: 'hidden' },
  driverMarker: {
    width: 32, height: 32, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  greenDotOuter: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(52,199,89,0.25)',
    justifyContent: 'center', alignItems: 'center',
  },
  greenDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  blackSqOuter: {
    width: 24, height: 24, borderRadius: 4,
    backgroundColor: 'rgba(11,11,11,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  blackSq: { width: 12, height: 12, borderRadius: 3, borderWidth: 2, borderColor: '#fff' },
  bottomPanel: {
    flex: 1,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    marginTop: -24,
    paddingHorizontal: appStyles.spacing.md,
    paddingTop: appStyles.spacing.sm,
    ...appStyles.shadows.heavy,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: appStyles.spacing.md,
  },
  phaseRow: {
    flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md,
    paddingVertical: appStyles.spacing.xs,
  },
  phaseDot: { width: 12, height: 12, borderRadius: 6 },
  passengerCard: {
    flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md,
    paddingVertical: appStyles.spacing.sm,
  },
  routeInfo: { paddingVertical: appStyles.spacing.xs },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md },
  routeDotGreen: { width: 8, height: 8, borderRadius: 4 },
  routeDotBlack: { width: 8, height: 8, borderRadius: 2 },
  routeConnector: { paddingLeft: 3, height: 14, justifyContent: 'center' },
  routeLineSmall: { width: 0, height: 10, borderLeftWidth: 2, borderStyle: 'dashed' },
  actionBtn: { marginTop: appStyles.spacing.md },
  actionBtnContent: { height: 56 },
  actionBtnLabel: { fontSize: 16, fontWeight: '700' },
  progressDots: {
    flexDirection: 'row', justifyContent: 'center', gap: 8,
    marginTop: appStyles.spacing.md,
  },
  progressDot: { width: 8, height: 8, borderRadius: 4 },
});
