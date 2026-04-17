import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Animated, Alert } from 'react-native';
import * as MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Surface, Button, Icon, Divider, IconButton, useTheme, Avatar } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { socketService } from '../services/socket';
import { useRideStore, RideStatus } from '../store/useRideStore';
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

type RidePhase = 'searching' | 'matched' | 'arriving' | 'arrived' | 'riding' | 'completed';

export const RideTrackingScreen = ({ navigation, route }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { 
    currentRideId, 
    status, 
    driverDetails, 
    driverLocation, 
    setRideId, 
    setRideStatus, 
    setDriverDetails, 
    updateDriverLocation,
    resetRide
  } = useRideStore();
  
  const { vehicle, pickup, dropoff } = route.params || {};
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const pickupCoords: [number, number] = pickup?.coords || [77.0082, 20.7002];
  const dropoffCoords: [number, number] = dropoff?.coords || [77.0170, 20.7050];

  useEffect(() => {
    // Listen for ride acceptance
    socketService.onRideAccepted((data) => {
      setRideId(data.rideId);
      setDriverDetails({
        name: data.driverName || 'Captain',
        rating: data.driverRating || 5.0,
        vehicleInfo: data.driverVehicle 
          ? `${data.driverVehicle.brand} ${data.driverVehicle.model} - ${data.driverVehicle.color}`
          : 'Vehicle details arriving',
        plateNumber: data.driverVehicle?.plateNumber || 'TBD',
        phone: '+91 00000 00000'
      });
      if (data.driverLocation) {
        updateDriverLocation(data.driverLocation[1], data.driverLocation[0]);
      }
      setRideStatus('accepted');
    });

    // Listen for status updates
    socketService.onRideStatusUpdated((data) => {
      const backendStatus = data.status;
      let newStatus: RideStatus = 'idle';
      
      switch (backendStatus) {
        case 'arriving': newStatus = 'arriving'; break;
        case 'arrived': newStatus = 'arrived'; break;
        case 'in_progress': newStatus = 'ongoing'; break;
        case 'completed': newStatus = 'completed'; break;
        case 'cancelled': newStatus = 'cancelled'; break;
        default: newStatus = 'searching';
      }
      setRideStatus(newStatus);
    });

    // Listen for driver location updates
    socketService.onDriverLocationBroadcast((data) => {
      updateDriverLocation(data.lat, data.lng);
    });

    // No drivers
    socketService.onNoDriversAvailable(() => {
      setRideStatus('cancelled');
      Alert.alert('No Drivers Found', 'Sorry, no drivers are available in your area right now.');
      navigation.goBack();
    });

    return () => {
      socketService.removeAllListeners();
    };
  }, []);

  const phase: RidePhase = 
    status === 'idle' || status === 'searching' ? 'searching' :
    status === 'accepted' ? 'matched' :
    status === 'arriving' || status === 'arrived' ? 'arriving' :
    status === 'ongoing' ? 'riding' : 'completed';

  // Pulse animation for searching
  useEffect(() => {
    if (phase === 'searching') {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.3, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      );
      anim.start();
      return () => anim.stop();
    }
  }, [phase, pulseAnim]);

  const getStatusText = () => {
    switch (status) {
      case 'searching': return 'Finding your ride...';
      case 'accepted': return 'Captain found!';
      case 'arriving': return 'Captain is on the way';
      case 'arrived': return 'Captain has arrived!';
      case 'ongoing': return 'Enjoy your ride!';
      case 'completed': return 'You have arrived!';
      default: return 'Ride Request...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'searching': return theme.colors.secondary;
      case 'accepted': return theme.colors.tertiary;
      case 'arriving': return '#FF9500';
      case 'arrived': return theme.colors.tertiary;
      case 'ongoing': return theme.colors.tertiary;
      case 'completed': return theme.colors.primary;
      default: return theme.colors.outline;
    }
  };

  const routeLine = {
    type: 'Feature' as const,
    geometry: {
      type: 'LineString' as const,
      coordinates: [pickupCoords, dropoffCoords],
    },
    properties: {},
  };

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
            centerCoordinate={phase === 'riding' || phase === 'completed' ? dropoffCoords : pickupCoords}
            zoomLevel={14.5}
            animationMode="flyTo"
            animationDuration={1200}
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

          {/* Pickup */}
          <MapLibreGL.MarkerView id="pickup" coordinate={pickupCoords}>
            <View style={styles.greenDotOuter}>
              <View style={[styles.greenDot, { backgroundColor: theme.colors.tertiary }]} />
            </View>
          </MapLibreGL.MarkerView>

          {/* Dropoff */}
          <MapLibreGL.MarkerView id="dropoff" coordinate={dropoffCoords}>
            <View style={styles.blackSqOuter}>
              <View style={[styles.blackSq, { backgroundColor: theme.colors.primary }]} />
            </View>
          </MapLibreGL.MarkerView>

          {/* Driver marker (when matched) */}
          {phase !== 'searching' && phase !== 'completed' && driverLocation && (
            <MapLibreGL.MarkerView id="driver" coordinate={[driverLocation.longitude, driverLocation.latitude]}>
              <View style={[styles.driverMarker, { backgroundColor: theme.colors.secondary }]}>
                <Icon source={vehicle?.type === 'bike' ? 'motorbike' : vehicle?.type === 'auto' ? 'rickshaw' : 'car-side'} size={18} color="#000" />
              </View>
            </MapLibreGL.MarkerView>
          )}
        </MapLibreGL.MapView>

        {/* Back button */}
        {phase === 'searching' && (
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

        {/* Status indicator */}
        <View style={styles.statusRow}>
          {phase === 'searching' ? (
            <Animated.View style={[styles.statusDot, { backgroundColor: getStatusColor(), transform: [{ scale: pulseAnim }] }]} />
          ) : (
            <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
          )}
          <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700', flex: 1 }}>
            {getStatusText()}
          </Text>
          {phase !== 'searching' && phase !== 'completed' && (
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {phase === 'matched' ? 'ETA 4 min' : phase === 'arriving' ? 'ETA 2 min' : '~8 min left'}
            </Text>
          )}
        </View>

        <Divider style={{ marginVertical: appStyles.spacing.sm }} />

        {/* Driver info (when matched) */}
        {phase !== 'searching' && driverDetails && (
          <View style={styles.driverCard}>
            <Avatar.Icon size={48} icon="account" style={{ backgroundColor: theme.colors.primaryContainer }} color={theme.colors.primary} />
            <View style={styles.driverInfo}>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
                {driverDetails.name}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {driverDetails.vehicleInfo} · {driverDetails.plateNumber}
              </Text>
              <View style={styles.ratingRow}>
                <Icon source="star" size={14} color={theme.colors.secondary} />
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 2 }}>
                  {driverDetails.rating} · Active
                </Text>
              </View>
            </View>
            <View style={styles.driverActions}>
              <IconButton icon="phone" size={20} mode="contained" containerColor={theme.colors.tertiaryContainer} iconColor={theme.colors.tertiary} onPress={() => {}} />
              <IconButton icon="message-text" size={20} mode="contained" containerColor={theme.colors.secondaryContainer} iconColor={theme.colors.secondary} onPress={() => {}} />
            </View>
          </View>
        )}

        {/* Trip details */}
        <View style={styles.tripRoute}>
          <View style={styles.tripRow}>
            <View style={[styles.tripDotGreen, { backgroundColor: theme.colors.tertiary }]} />
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, flex: 1 }}>{pickup?.name || 'Pickup'}</Text>
          </View>
          <View style={styles.tripConnector}>
            <View style={[styles.tripLine, { borderColor: theme.colors.outline }]} />
          </View>
          <View style={styles.tripRow}>
            <View style={[styles.tripDotBlack, { backgroundColor: theme.colors.primary }]} />
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, flex: 1 }}>{dropoff?.name || 'Destination'}</Text>
          </View>
        </View>

        {/* Completed state */}
        {phase === 'completed' && (
          <View style={styles.completedSection}>
            <Surface style={[styles.fareCard, { backgroundColor: theme.colors.primaryContainer }]} elevation={0}>
              <Text variant="labelMedium" style={{ color: theme.colors.onPrimaryContainer }}>Total Fare</Text>
              <Text variant="headlineLarge" style={{ color: theme.colors.onPrimaryContainer, fontWeight: '800' }}>
                ₹{vehicle?.price || 60}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer, opacity: 0.7 }}>Cash Payment</Text>
            </Surface>
            <Button
              mode="contained"
              onPress={() => navigation.popToTop()}
              contentStyle={styles.doneBtnContent}
              labelStyle={styles.doneBtnLabel}
              style={[styles.doneBtn, { borderRadius: theme.roundness }]}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
            >
              Done · Rate your ride
            </Button>
          </View>
        )}

        {/* Cancel (only during searching) */}
        {phase === 'searching' && (
          <Button
            mode="outlined"
            onPress={() => navigation.goBack()}
            style={{ borderRadius: theme.roundness, borderColor: theme.colors.error, marginTop: appStyles.spacing.md }}
            textColor={theme.colors.error}
          >
            Cancel Search
          </Button>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapContainer: { height: SCREEN_HEIGHT * 0.45, width: '100%' },
  backContainer: { position: 'absolute', left: 16, zIndex: 10 },
  backSurface: { borderRadius: 9999, overflow: 'hidden' },
  greenDotOuter: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(52,199,89,0.25)', justifyContent: 'center', alignItems: 'center' },
  greenDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  blackSqOuter: { width: 24, height: 24, borderRadius: 4, backgroundColor: 'rgba(11,11,11,0.15)', justifyContent: 'center', alignItems: 'center' },
  blackSq: { width: 12, height: 12, borderRadius: 3, borderWidth: 2, borderColor: '#fff' },
  driverMarker: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  bottomPanel: {
    flex: 1,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    marginTop: -24,
    paddingHorizontal: appStyles.spacing.md,
    paddingTop: appStyles.spacing.sm,
    ...appStyles.shadows.heavy,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: appStyles.spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md, paddingVertical: appStyles.spacing.sm },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  driverCard: { flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md, paddingVertical: appStyles.spacing.md },
  driverInfo: { flex: 1 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  driverActions: { flexDirection: 'row', gap: 4 },
  tripRoute: { paddingVertical: appStyles.spacing.sm },
  tripRow: { flexDirection: 'row', alignItems: 'center', gap: appStyles.spacing.md },
  tripConnector: { paddingLeft: 5, height: 20, justifyContent: 'center' },
  tripLine: { width: 0, height: 14, borderLeftWidth: 2, borderStyle: 'dashed' },
  tripDotGreen: { width: 10, height: 10, borderRadius: 5 },
  tripDotBlack: { width: 10, height: 10, borderRadius: 2 },
  completedSection: { marginTop: appStyles.spacing.md, gap: appStyles.spacing.md },
  fareCard: { borderRadius: 16, padding: appStyles.spacing.lg, alignItems: 'center' },
  doneBtn: {},
  doneBtnContent: { height: 56 },
  doneBtnLabel: { fontSize: 16, fontWeight: '700' },
});
