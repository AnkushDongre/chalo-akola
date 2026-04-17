import React, { useState, useRef } from 'react';
import { View, StyleSheet, Dimensions, ScrollView, Alert } from 'react-native';
import * as MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appbar, Text, Surface, Button, Divider, Icon, TouchableRipple, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { VehicleOption, VehicleType } from '../components/VehicleOption';
import { socketService } from '../services/socket';
import { useAuthStore } from '../store/useAuthStore';
import { useRideStore } from '../store/useRideStore';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const VEHICLES: VehicleType[] = [
  { id: '1', name: 'Akola Bike', timeAway: '3 min', capacity: 1, price: 35, iconName: 'motorbike', type: 'bike' },
  { id: '2', name: 'Auto Rickshaw', timeAway: '5 min', capacity: 3, price: 60, iconName: 'rickshaw', type: 'auto' },
  { id: '3', name: 'Mini Cab', timeAway: '8 min', capacity: 4, price: 120, iconName: 'car', type: 'cab' },
];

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

export const RideConfirmScreen = ({ navigation, route }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { setSearchLocations, setRideStatus } = useRideStore();
  const { pickup, dropoff, vehicle: initialVehicle } = route.params || {};
  const [selectedVehicle, setSelectedVehicle] = useState<string>(initialVehicle?.id || '1');

  const pickupCoords: [number, number] = pickup?.coords || [77.0082, 20.7002];
  const dropoffCoords: [number, number] = dropoff?.coords || [77.0170, 20.7050];

  // Calculate center between pickup and dropoff
  const centerCoords: [number, number] = [
    (pickupCoords[0] + dropoffCoords[0]) / 2,
    (pickupCoords[1] + dropoffCoords[1]) / 2,
  ];

  // Route line between pickup and dropoff
  const routeLine = {
    type: 'Feature' as const,
    geometry: {
      type: 'LineString' as const,
      coordinates: [pickupCoords, dropoffCoords],
    },
    properties: {},
  };

  const selectedVehicleData = VEHICLES.find(v => v.id === selectedVehicle);

  // Estimate distance (very rough)
  const distKm = Math.sqrt(
    Math.pow((dropoffCoords[0] - pickupCoords[0]) * 111, 2) +
    Math.pow((dropoffCoords[1] - pickupCoords[1]) * 111, 2)
  ).toFixed(1);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Top App Bar */}
      <Appbar.Header style={{ backgroundColor: 'transparent', position: 'absolute', zIndex: 10, width: '100%', top: 0 }}>
        <Appbar.BackAction onPress={() => navigation.goBack()} style={styles.backBtn} />
        <Appbar.Content title="" />
      </Appbar.Header>

      {/* Map with route */}
      <View style={styles.mapContainer}>
        <MapLibreGL.MapView
          style={StyleSheet.absoluteFill}
          mapStyle={JSON.stringify(OSM_STYLE)}
          logoEnabled={false}
          attributionEnabled={false}
        >
          <MapLibreGL.Camera
            centerCoordinate={centerCoords}
            zoomLevel={13.5}
            animationMode="flyTo"
            animationDuration={800}
          />

          {/* Route line */}
          <MapLibreGL.ShapeSource id="route-line" shape={routeLine}>
            <MapLibreGL.LineLayer
              id="route-line-layer"
              style={{
                lineColor: '#0B0B0B',
                lineWidth: 4,
                lineDasharray: [2, 2],
                lineCap: 'round',
              }}
            />
          </MapLibreGL.ShapeSource>

          {/* Pickup marker */}
          <MapLibreGL.MarkerView id="pickup" coordinate={pickupCoords}>
            <View style={styles.pickupMarker}>
              <View style={[styles.pickupDot, { backgroundColor: theme.colors.tertiary }]} />
            </View>
          </MapLibreGL.MarkerView>

          {/* Dropoff marker */}
          <MapLibreGL.MarkerView id="dropoff" coordinate={dropoffCoords}>
            <View style={styles.dropoffMarker}>
              <View style={[styles.dropoffSquare, { backgroundColor: theme.colors.primary }]} />
            </View>
          </MapLibreGL.MarkerView>
        </MapLibreGL.MapView>
      </View>

      {/* Bottom details */}
      <View style={[styles.bottomPanel, { backgroundColor: theme.colors.background, paddingBottom: (insets.bottom || appStyles.spacing.md) + appStyles.spacing.sm }]}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.outlineVariant }]} />

        {/* Route info */}
        <View style={styles.routeInfoContainer}>
          <View style={styles.routeRow}>
            <View style={[styles.routeDotGreen, { backgroundColor: theme.colors.tertiary }]} />
            <View style={styles.routeTextContainer}>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>PICKUP</Text>
              <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>
                {pickup?.name || 'Current Location'}
              </Text>
            </View>
          </View>
          <View style={styles.routeConnector}>
            <View style={[styles.routeConnectorLine, { borderColor: theme.colors.outline }]} />
            <Text variant="labelSmall" style={[styles.distBadge, { color: theme.colors.onSurfaceVariant, backgroundColor: theme.colors.surfaceVariant }]}>
              ~{distKm} km
            </Text>
          </View>
          <View style={styles.routeRow}>
            <View style={[styles.routeDotBlack, { backgroundColor: theme.colors.primary }]} />
            <View style={styles.routeTextContainer}>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>DROP-OFF</Text>
              <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>
                {dropoff?.name || 'Destination'}
              </Text>
            </View>
          </View>
        </View>

        <Divider style={{ marginVertical: appStyles.spacing.sm }} />

        {/* Vehicle selection */}
        <Text variant="titleMedium" style={{ color: theme.colors.onBackground, fontWeight: '700', marginBottom: appStyles.spacing.sm }}>
          Select ride
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: appStyles.spacing.md }}>
          {VEHICLES.map(v => (
            <TouchableRipple
              key={v.id}
              onPress={() => setSelectedVehicle(v.id)}
              style={[
                styles.vehicleChip,
                {
                  backgroundColor: selectedVehicle === v.id ? theme.colors.primaryContainer : theme.colors.surfaceVariant,
                  borderColor: selectedVehicle === v.id ? theme.colors.primary : 'transparent',
                },
              ]}
            >
              <View style={styles.vehicleChipInner}>
                <Icon source={v.type === 'bike' ? 'motorbike' : v.type === 'auto' ? 'rickshaw' : 'car-side'} size={24} color={selectedVehicle === v.id ? theme.colors.primary : theme.colors.onSurfaceVariant} />
                <Text variant="labelLarge" style={{ color: selectedVehicle === v.id ? theme.colors.primary : theme.colors.onSurface, fontWeight: '700' }}>
                  ₹{v.price}
                </Text>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>{v.timeAway}</Text>
              </View>
            </TouchableRipple>
          ))}
        </ScrollView>

        {/* Confirm button */}
        <Button
          mode="contained"
          onPress={() => {
            if (!user?.id) return;

            setSearchLocations(
              { ...pickup, latitude: pickupCoords[1], longitude: pickupCoords[0] },
              { ...dropoff, latitude: dropoffCoords[1], longitude: dropoffCoords[0] }
            );
            setRideStatus('searching');

            socketService.requestRide({
              riderId: user.id,
              passengerName: user.name || user.phone,
              passengerRating: 5.0,
              vehicleType: selectedVehicleData?.type || 'bike',
              pickupCoords: pickupCoords,
              pickupName: pickup?.name || 'Current Location',
              dropOffCoords: dropoffCoords,
              dropOffName: dropoff?.name || 'Destination',
              fare: selectedVehicleData?.price || 0,
              distance: `${distKm} km`,
            });

            navigation.navigate('RideTracking', {
              vehicle: selectedVehicleData,
              pickup,
              dropoff,
            });
          }}
          contentStyle={styles.confirmBtnContent}
          labelStyle={styles.confirmBtnLabel}
          style={[styles.confirmBtn, { borderRadius: theme.roundness }]}
          buttonColor={theme.colors.primary}
          textColor={theme.colors.onPrimary}
          icon="check-circle"
        >
          Confirm {selectedVehicleData?.name} · ₹{selectedVehicleData?.price}
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20 },
  mapContainer: { height: SCREEN_HEIGHT * 0.42, width: '100%' },
  pickupMarker: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(52, 199, 89, 0.25)',
    justifyContent: 'center', alignItems: 'center',
  },
  pickupDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  dropoffMarker: {
    width: 24, height: 24, borderRadius: 4,
    backgroundColor: 'rgba(11, 11, 11, 0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  dropoffSquare: { width: 12, height: 12, borderRadius: 3, borderWidth: 2, borderColor: '#fff' },
  bottomPanel: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -24,
    paddingHorizontal: appStyles.spacing.md,
    paddingTop: appStyles.spacing.sm,
    ...appStyles.shadows.heavy,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: appStyles.spacing.md,
  },
  routeInfoContainer: {
    paddingVertical: appStyles.spacing.sm,
  },
  routeRow: {
    flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md,
  },
  routeDotGreen: { width: 12, height: 12, borderRadius: 6 },
  routeDotBlack: { width: 12, height: 12, borderRadius: 3 },
  routeTextContainer: { flex: 1 },
  routeConnector: {
    paddingLeft: 5, height: 32, justifyContent: 'center',
    flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.sm,
  },
  routeConnectorLine: {
    width: 0, height: 24, borderLeftWidth: 2, borderStyle: 'dashed',
  },
  distBadge: {
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, fontSize: 10, fontWeight: '700',
  },
  vehicleChip: {
    marginRight: appStyles.spacing.sm,
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: appStyles.spacing.md,
    paddingVertical: appStyles.spacing.sm,
    minWidth: 100,
  },
  vehicleChipInner: {
    alignItems: 'center', gap: 4,
  },
  confirmBtn: { marginBottom: appStyles.spacing.xs },
  confirmBtnContent: { height: 56 },
  confirmBtnLabel: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
});
