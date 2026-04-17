import React, { useState } from 'react';
import { View, StyleSheet, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appbar, Searchbar, Text, Surface, Icon, TouchableRipple, Divider, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';

// Akola locations with real coordinates [lng, lat]
const AKOLA_LOCATIONS = [
  { id: '1', title: 'Akola Junction Railway Station', subtitle: 'Railway Station Road, Ramdaspeth', coords: [77.0170, 20.7050] },
  { id: '2', title: 'Tower Chowk', subtitle: 'Main Market Area, Akola', coords: [77.0082, 20.7002] },
  { id: '3', title: 'Nehru Park', subtitle: 'Civil Lines, Akola', coords: [77.0020, 20.7090] },
  { id: '4', title: 'Government Medical College', subtitle: 'GMC Road, Collector Office Area', coords: [77.0155, 20.7123] },
  { id: '5', title: 'Shivaji College', subtitle: 'Murtizapur Road', coords: [76.9952, 20.6940] },
  { id: '6', title: 'MSRTC Bus Stand', subtitle: 'Central Bus Station, Akola', coords: [77.0060, 20.7030] },
  { id: '7', title: 'Ratanlal Plots', subtitle: 'Near Jatharpeth', coords: [76.9980, 20.6910] },
  { id: '8', title: 'Tajnapeth', subtitle: 'Tajnapeth Area, Akola', coords: [77.0140, 20.6960] },
  { id: '9', title: 'Geeta Nagar', subtitle: 'Near Bypass Road', coords: [76.9900, 20.7100] },
  { id: '10', title: 'Tapadia Nagar', subtitle: 'Tapadia Layout, Akola', coords: [77.0210, 20.6880] },
  { id: '11', title: 'Kali Mandir Chowk', subtitle: 'Old City, Akola', coords: [77.0100, 20.7015] },
  { id: '12', title: 'Akola Fort', subtitle: 'Historic Akola Fort Area', coords: [77.0050, 20.7060] },
];

// Saved locations
const SAVED_LOCATIONS = [
  { id: 'home', title: 'Home', subtitle: 'Geeta Nagar, Akola', icon: 'home', coords: [76.9900, 20.7100] },
  { id: 'work', title: 'Work', subtitle: 'Civil Lines, Akola', icon: 'briefcase', coords: [77.0020, 20.7090] },
];

export const LocationSearchScreen = ({ navigation, route }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLocations = AKOLA_LOCATIONS.filter(l =>
    l.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectLocation = (location: typeof AKOLA_LOCATIONS[0]) => {
    navigation.navigate('RideConfirm', {
      pickup: { name: 'Current Location', coords: [77.0082, 20.7002] },
      dropoff: { name: location.title, coords: location.coords },
    });
  };

  const renderSavedItem = ({ item }: { item: typeof SAVED_LOCATIONS[0] }) => (
    <TouchableRipple
      onPress={() => handleSelectLocation({ ...item, id: item.id, title: item.title, subtitle: item.subtitle, coords: item.coords })}
      rippleColor={theme.colors.primaryContainer}
    >
      <View style={styles.locationItem}>
        <Surface style={[styles.iconCircle, { backgroundColor: theme.colors.secondaryContainer }]} elevation={0}>
          <Icon source={item.icon} size={22} color={theme.colors.secondary} />
        </Surface>
        <View style={styles.locationTextContainer}>
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
            {item.title}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {item.subtitle}
          </Text>
        </View>
        <Icon source="chevron-right" size={20} color={theme.colors.outlineVariant} />
      </View>
    </TouchableRipple>
  );

  const renderLocationItem = ({ item }: { item: typeof AKOLA_LOCATIONS[0] }) => (
    <TouchableRipple
      onPress={() => handleSelectLocation(item)}
      rippleColor={theme.colors.primaryContainer}
    >
      <View style={styles.locationItem}>
        <Surface style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
          <Icon source="map-marker" size={22} color={theme.colors.onSurfaceVariant} />
        </Surface>
        <View style={styles.locationTextContainer}>
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>
            {item.title}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {item.subtitle}
          </Text>
        </View>
        <Icon source="chevron-right" size={20} color={theme.colors.outlineVariant} />
      </View>
    </TouchableRipple>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Material App Bar */}
      <Appbar.Header
        elevated
        style={{ backgroundColor: theme.colors.background, paddingTop: insets.top ? 0 : undefined }}
      >
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Select Destination" titleStyle={{ fontWeight: '700' }} />
      </Appbar.Header>

      {/* Pickup / Drop-off Inputs */}
      <Surface style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]} elevation={0}>
        {/* Pickup */}
        <View style={styles.inputRow}>
          <View style={[styles.dotGreen, { backgroundColor: theme.colors.tertiary }]} />
          <View style={[styles.inputBox, { backgroundColor: theme.colors.background, borderRadius: theme.roundness / 2 }]}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>📍 Current Location</Text>
          </View>
        </View>

        {/* Connector line */}
        <View style={styles.connectorContainer}>
          <View style={[styles.connector, { borderColor: theme.colors.outlineVariant }]} />
        </View>

        {/* Drop-off */}
        <View style={styles.inputRow}>
          <View style={[styles.dotBlack, { backgroundColor: theme.colors.primary }]} />
          <Searchbar
            placeholder="Where to in Akola?"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
            style={[styles.searchBar, { backgroundColor: theme.colors.background, borderRadius: theme.roundness / 2 }]}
            inputStyle={styles.searchInput}
            elevation={0}
          />
        </View>
      </Surface>

      <FlatList
        data={filteredLocations}
        keyExtractor={item => item.id}
        renderItem={renderLocationItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <Divider style={{ marginLeft: 72 }} />}
        ListHeaderComponent={
          searchQuery.length === 0 ? (
            <View>
              <Text variant="labelLarge" style={[styles.sectionHeader, { color: theme.colors.onSurfaceVariant }]}>
                SAVED PLACES
              </Text>
              {SAVED_LOCATIONS.map(loc => (
                <View key={loc.id}>
                  {renderSavedItem({ item: loc })}
                  <Divider style={{ marginLeft: 72 }} />
                </View>
              ))}
              <Text variant="labelLarge" style={[styles.sectionHeader, { color: theme.colors.onSurfaceVariant, marginTop: appStyles.spacing.md }]}>
                NEARBY IN AKOLA
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon source="map-search" size={48} color={theme.colors.outlineVariant} />
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: appStyles.spacing.md }}>
              No locations found in Akola
            </Text>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    padding: appStyles.spacing.lg,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: appStyles.spacing.md,
  },
  dotGreen: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotBlack: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  inputBox: {
    flex: 1,
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: appStyles.spacing.md,
    ...appStyles.shadows.light,
  },
  connectorContainer: {
    paddingLeft: 5,
    height: 24,
    justifyContent: 'center',
  },
  connector: {
    width: 0,
    height: 18,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  searchBar: {
    flex: 1,
    height: 48,
    ...appStyles.shadows.light,
  },
  searchInput: {
    fontSize: 15,
  },
  sectionHeader: {
    paddingHorizontal: appStyles.spacing.md,
    paddingVertical: appStyles.spacing.sm,
    fontWeight: '700',
    letterSpacing: 1,
    fontSize: 11,
  },
  listContent: {
    paddingTop: appStyles.spacing.sm,
    paddingBottom: appStyles.spacing.xl,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: appStyles.spacing.md,
    paddingVertical: appStyles.spacing.md,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: appStyles.spacing.md,
  },
  locationTextContainer: {
    flex: 1,
    marginRight: appStyles.spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: appStyles.spacing.xxl * 2,
  },
});
