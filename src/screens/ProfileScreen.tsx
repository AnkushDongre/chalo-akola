import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appbar, Text, Surface, Avatar, Divider, Icon, TouchableRipple, Button, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { useAuthStore } from '../store/useAuthStore';
import { useShallow } from 'zustand/shallow';
import { socketService } from '../services/socket';

const MENU_ITEMS = [
  { id: '1', icon: 'clock-outline', label: 'Your Rides', subtitle: 'View ride history' },
  { id: '2', icon: 'wallet-outline', label: 'Payment', subtitle: 'Cash, UPI, Wallet' },
  { id: '3', icon: 'ticket-percent-outline', label: 'Offers & Coupons', subtitle: 'Akola specials' },
  { id: '4', icon: 'shield-check-outline', label: 'Safety', subtitle: 'Emergency contacts & SOS' },
  { id: '5', icon: 'help-circle-outline', label: 'Help & Support', subtitle: 'FAQ & contact us' },
  { id: '6', icon: 'cog-outline', label: 'Settings', subtitle: 'Notifications, language' },
  { id: '7', icon: 'information-outline', label: 'About Chalo Akola', subtitle: 'Version 1.0.0' },
];

export const ProfileScreen = ({ navigation }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user, role, logout } = useAuthStore(useShallow(state => ({ 
    user: state.user, 
    role: state.role,
    logout: state.logout 
  })));

  const handleLogout = () => {
    socketService.disconnect();
    logout();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header elevated style={{ backgroundColor: theme.colors.background }}>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Profile" titleStyle={{ fontWeight: '700' }} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={{ paddingBottom: (insets.bottom || 16) + 24 }}>
        {/* Profile Header */}
        <Surface style={[styles.profileCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
          <Avatar.Icon size={72} icon="account" style={{ backgroundColor: theme.colors.primaryContainer }} color={theme.colors.primary} />
          <View style={styles.profileInfo}>
            <Text variant="headlineSmall" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>
              {user?.name || 'Passenger'}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {user?.phone || '+91 -'}
            </Text>
            <View style={styles.ratingBadge}>
              <Icon source="star" size={14} color={theme.colors.secondary} />
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 4 }}>
                4.9 · {role === 'driver' ? 'Captain' : 'Rider'}
              </Text>
            </View>
          </View>
          <Icon source="pencil" size={20} color={theme.colors.onSurfaceVariant} />
        </Surface>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <Surface style={[styles.statCard, { backgroundColor: theme.colors.primaryContainer }]} elevation={0}>
            <Text variant="headlineMedium" style={{ color: theme.colors.onPrimaryContainer, fontWeight: '800' }}>47</Text>
            <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer }}>Total Rides</Text>
          </Surface>
          <Surface style={[styles.statCard, { backgroundColor: theme.colors.secondaryContainer }]} elevation={0}>
            <Text variant="headlineMedium" style={{ color: theme.colors.onSecondaryContainer, fontWeight: '800' }}>₹2,340</Text>
            <Text variant="labelSmall" style={{ color: theme.colors.onSecondaryContainer }}>Total Spent</Text>
          </Surface>
          <Surface style={[styles.statCard, { backgroundColor: theme.colors.tertiaryContainer }]} elevation={0}>
            <Text variant="headlineMedium" style={{ color: theme.colors.onTertiaryContainer, fontWeight: '800' }}>23</Text>
            <Text variant="labelSmall" style={{ color: theme.colors.onTertiaryContainer }}>This Month</Text>
          </Surface>
        </View>

        <Divider style={{ marginHorizontal: appStyles.spacing.md }} />

        {/* Menu Items */}
        <View style={styles.menuSection}>
          {MENU_ITEMS.map(item => (
            <TouchableRipple
              key={item.id}
              onPress={() => {}}
              rippleColor={theme.colors.primaryContainer}
            >
              <View style={styles.menuItem}>
                <Surface style={[styles.menuIconBg, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
                  <Icon source={item.icon} size={22} color={theme.colors.onSurfaceVariant} />
                </Surface>
                <View style={styles.menuTextContainer}>
                  <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>{item.label}</Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{item.subtitle}</Text>
                </View>
                <Icon source="chevron-right" size={20} color={theme.colors.outlineVariant} />
              </View>
            </TouchableRipple>
          ))}
        </View>

        {/* Logout */}
        <View style={styles.logoutContainer}>
          <Button
            mode="contained"
            onPress={handleLogout}
            icon="logout"
            buttonColor={theme.colors.error}
            textColor="#fff"
            style={{ borderRadius: 12 }}
            contentStyle={{ height: 50 }}
          >
            Log Out
          </Button>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: appStyles.spacing.lg,
    margin: appStyles.spacing.md,
    borderRadius: 20,
    gap: appStyles.spacing.md,
  },
  profileInfo: { flex: 1 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: appStyles.spacing.md,
    gap: appStyles.spacing.sm,
    marginBottom: appStyles.spacing.lg,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: appStyles.spacing.md,
    alignItems: 'center',
  },
  menuSection: {
    paddingTop: appStyles.spacing.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: appStyles.spacing.lg,
    paddingVertical: appStyles.spacing.md,
    gap: appStyles.spacing.md,
  },
  menuIconBg: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTextContainer: { flex: 1 },
  logoutContainer: {
    padding: appStyles.spacing.lg,
    paddingTop: appStyles.spacing.xl,
  },
});
