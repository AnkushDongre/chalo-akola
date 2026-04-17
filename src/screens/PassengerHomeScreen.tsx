import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, Animated, Alert, Platform, PermissionsAndroid } from 'react-native';
import * as MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Text, Surface, Button, useTheme, Divider, Icon } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { VehicleOption, VehicleType } from '../components/VehicleOption';
import { socketService } from '../services/socket';
import { getNearbyDrivers } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { useRideStore } from '../store/useRideStore';

// MapLibre natively stripped access token methods in v10

const { height } = Dimensions.get('window');

const VEHICLES: VehicleType[] = [
  { id: '1', name: 'Akola Bike', timeAway: '3 min', capacity: 1, price: 35, iconName: 'motorbike', type: 'bike' },
  { id: '2', name: 'Auto', timeAway: '5 min', capacity: 3, price: 60, iconName: 'rickshaw', type: 'auto' },
  { id: '3', name: 'Mini Cab', timeAway: '8 min', capacity: 4, price: 120, iconName: 'car', type: 'cab' },
];

// Akola center coordinates [lng, lat]
const AKOLA_CENTER: [number, number] = [77.0082, 20.7002];

// OpenStreetMap free tile style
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

export const PassengerHomeScreen = ({ navigation }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { setRideStatus, resetRide } = useRideStore();
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>('1');
  const cameraRef = useRef<any>(null);

  // Animation for bottom sheet sliding up
  const slideAnim = useRef(new Animated.Value(height)).current;

  const [location, setLocation] = useState<[number, number]>(AKOLA_CENTER);
  const [nearbyDrivers, setNearbyDrivers] = useState<any[]>([]);

  useEffect(() => {
    const requestPerms = async () => {
      try {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      } catch (err) { console.warn(err); }
    };
    requestPerms();

    if (user?.id) {
      socketService.connect();
      socketService.riderGoOnline(user.id);
      resetRide();
    }

    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 50,
      friction: 8,
      useNativeDriver: true,
    }).start();

    return () => {
      // Keep connected if we want, but register offline if needed
    };
  }, [slideAnim, user?.id]);

  const selectedVehicleData = VEHICLES.find(v => v.id === selectedVehicle);

  // Poll for nearby drivers
  useEffect(() => {
    let interval: any;
    if (location && selectedVehicleData) {
      const fetchDrivers = async () => {
        try {
          const res = await getNearbyDrivers(location[0], location[1], 5000, selectedVehicleData.type);
          if (res.drivers) {
            setNearbyDrivers(res.drivers);
          }
        } catch (err) {
          // ignore silent polling errors
        }
      };
      
      fetchDrivers(); // initial fetch
      interval = setInterval(fetchDrivers, 6000);
    }
    return () => {
      if (interval) clearInterval(interval);
    }
  }, [location, selectedVehicleData]);

  const handleLocationUpdate = (loc: any) => {
    if (loc?.coords) {
      setLocation([loc.coords.longitude, loc.coords.latitude]);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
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
        />

        {/* Large Custom Passenger Marker (Hovering right above actual GPS reading) */}
        <MapLibreGL.MarkerView id="passenger-current-location" coordinate={location}>
          <View style={styles.markerOuter}>
            <View style={[styles.markerInner, { backgroundColor: theme.colors.tertiary }]} />
          </View>
        </MapLibreGL.MarkerView>

        {/* Live Drivers on Map */}
        {nearbyDrivers.map((driver) => (
          <MapLibreGL.MarkerView 
            key={driver._id} 
            id={`driver-${driver._id}`} 
            coordinate={driver.location.coordinates}
          >
           <View style={{
             width: 44, height: 44, backgroundColor: theme.colors.surface, 
             borderRadius: 22, elevation: 4, justifyContent: 'center', alignItems: 'center',
             borderWidth: 3, borderColor: theme.colors.primary
           }}>
             <Icon 
              source={driver.vehicleType === 'bike' ? 'motorbike' : driver.vehicleType === 'auto' ? 'rickshaw' : 'car-side'} 
              size={24} 
              color={theme.colors.primary} 
             />
           </View>
          </MapLibreGL.MarkerView>
        ))}

      </MapLibreGL.MapView>

      {/* Floating Menu Button */}
      <View style={[styles.headerContainer, { top: (insets.top || appStyles.spacing.md) + 4 }]}>
        <Surface style={styles.menuSurface} elevation={3}>
          <IconButton
            icon="menu"
            size={26}
            onPress={() => navigation.navigate('Profile')}
            iconColor={theme.colors.onSurface}
          />
        </Surface>
      </View>

      {/* Floating Search Bar */}
      <View style={[styles.searchContainer, { top: insets.top ? insets.top + 64 : 84 }]}>
        <Surface style={[styles.searchSurface, { borderRadius: theme.roundness }]} elevation={3}>
          <IconButton icon="circle-medium" size={20} iconColor={theme.colors.tertiary} style={styles.searchIcon} />
          <Text
            variant="titleSmall"
            style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}
            onPress={() => navigation.navigate('LocationSearch')}
          >
            Where to in Akola?
          </Text>
          <IconButton icon="magnify" size={22} iconColor={theme.colors.onSurfaceVariant} onPress={() => navigation.navigate('LocationSearch')} />
        </Surface>
      </View>

      {/* Map controls */}
      <View style={[styles.mapControls, { bottom: 340 }]}>
        <Surface style={styles.controlBtn} elevation={3}>
          <IconButton
            icon="crosshairs-gps"
            size={22}
            iconColor={theme.colors.primary}
            onPress={() => {
              cameraRef.current?.setCamera({
                centerCoordinate: location,
                zoomLevel: 16,
                animationDuration: 800,
              });
            }}
          />
        </Surface>
      </View>

      {/* Bottom Sheet */}
      <Animated.View
        style={[
          styles.bottomSheet,
          {
            transform: [{ translateY: slideAnim }],
            paddingBottom: (insets.bottom || appStyles.spacing.md) + appStyles.spacing.sm,
            backgroundColor: theme.colors.background,
          },
        ]}
      >
        {/* Handle bar */}
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.outlineVariant }]} />

        <Text variant="headlineSmall" style={[styles.sheetTitle, { color: theme.colors.onBackground }]}>
          Choose a ride
        </Text>

        {VEHICLES.map(vehicle => (
          <VehicleOption
            key={vehicle.id}
            vehicle={vehicle}
            isSelected={selectedVehicle === vehicle.id}
            onSelect={setSelectedVehicle}
          />
        ))}

        <Divider style={{ marginVertical: appStyles.spacing.sm }} />

        {/* Booking Summary */}
        {selectedVehicleData && (
          <View style={styles.summaryRow}>
            <View>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>Estimated fare</Text>
              <Text variant="headlineMedium" style={{ color: theme.colors.onBackground, fontWeight: '800' }}>
                ₹{selectedVehicleData.price}
              </Text>
            </View>
            <Text variant="labelSmall" style={{ color: theme.colors.tertiary }}>
              {selectedVehicleData.timeAway} away
            </Text>
          </View>
        )}

        <Button
          mode="contained"
          onPress={() => navigation.navigate('RideConfirm', {
            vehicle: selectedVehicleData,
            pickup: { name: 'My Current Location', coords: location },
            dropoff: { name: 'Akola Junction', coords: [77.0170, 20.7050] },
          })}
          contentStyle={styles.bookButtonContent}
          labelStyle={styles.bookButtonLabel}
          style={[styles.bookButton, { borderRadius: theme.roundness }]}
          buttonColor={theme.colors.primary}
          textColor={theme.colors.onPrimary}
          icon="check-circle"
        >
          Book Now
        </Button>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  markerOuter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(52, 199, 89, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3.5,
    borderColor: '#fff',
  },
  headerContainer: {
    position: 'absolute',
    left: appStyles.spacing.md,
    zIndex: 10,
  },
  menuSurface: {
    borderRadius: 9999,
    overflow: 'hidden',
  },
  searchContainer: {
    position: 'absolute',
    left: appStyles.spacing.md,
    right: appStyles.spacing.md,
    zIndex: 10,
  },
  searchSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 4,
    overflow: 'hidden',
  },
  searchIcon: {
    margin: 0,
  },
  mapControls: {
    position: 'absolute',
    right: appStyles.spacing.md,
    zIndex: 10,
  },
  controlBtn: {
    borderRadius: 9999,
    overflow: 'hidden',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: appStyles.spacing.md,
    paddingTop: appStyles.spacing.sm,
    ...appStyles.shadows.heavy,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: appStyles.spacing.md,
  },
  sheetTitle: {
    fontWeight: '700',
    marginBottom: appStyles.spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: appStyles.spacing.md,
    paddingHorizontal: appStyles.spacing.xs,
  },
  bookButton: {
    marginBottom: appStyles.spacing.xs,
  },
  bookButtonContent: {
    height: 56,
  },
  bookButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
