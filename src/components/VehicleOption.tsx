import React from 'react';
import { View, StyleSheet } from 'react-native';
import { TouchableRipple, Surface, Text, Icon, Chip, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';

export interface VehicleType {
  id: string;
  name: string;
  timeAway: string;
  capacity: number;
  price: number;
  iconName: string;
  type: 'bike' | 'auto' | 'cab';
}

interface VehicleOptionProps {
  vehicle: VehicleType;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const VEHICLE_ICONS: Record<string, string> = {
  bike: 'motorbike',
  auto: 'rickshaw',
  cab: 'car-side',
};

export const VehicleOption: React.FC<VehicleOptionProps> = ({ vehicle, isSelected, onSelect }) => {
  const theme = useTheme<MD3Theme>();

  return (
    <Surface
      style={[
        styles.container,
        {
          borderRadius: theme.roundness,
          backgroundColor: isSelected ? theme.colors.primaryContainer : theme.colors.surface,
          borderColor: isSelected ? theme.colors.primary : 'transparent',
        },
      ]}
      elevation={isSelected ? 2 : 0}
    >
      <TouchableRipple
        onPress={() => onSelect(vehicle.id)}
        borderless
        style={[styles.touchable, { borderRadius: theme.roundness }]}
        rippleColor={theme.colors.primaryContainer}
      >
        <View style={styles.row}>
          {/* Vehicle Icon */}
          <View style={[styles.iconContainer, { backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceVariant }]}>
            <Icon
              source={VEHICLE_ICONS[vehicle.type] || 'car'}
              size={32}
              color={isSelected ? theme.colors.onPrimary : theme.colors.onSurface}
            />
          </View>

          {/* Details */}
          <View style={styles.detailsContainer}>
            <View style={styles.headerRow}>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>
                {vehicle.name}
              </Text>
              <Chip
                compact
                mode="flat"
                textStyle={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}
                style={[styles.chip, { backgroundColor: theme.colors.surfaceVariant }]}
                icon="account"
              >
                {vehicle.capacity}
              </Chip>
            </View>
            <Text variant="labelMedium" style={{ color: theme.colors.tertiary, fontWeight: '600' }}>
              {vehicle.timeAway} away
            </Text>
          </View>

          {/* Price */}
          <View style={styles.priceContainer}>
            <Text variant="titleLarge" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>
              ₹{vehicle.price}
            </Text>
          </View>
        </View>
      </TouchableRipple>
    </Surface>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: appStyles.spacing.sm,
    borderWidth: 2,
    overflow: 'hidden',
  },
  touchable: {
    padding: appStyles.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsContainer: {
    flex: 1,
    paddingLeft: appStyles.spacing.md,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  chip: {
    height: 24,
  },
  priceContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: appStyles.spacing.sm,
  },
});
