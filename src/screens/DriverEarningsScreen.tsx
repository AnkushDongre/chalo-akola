import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appbar, Text, Surface, Divider, Icon, Button, useTheme, SegmentedButtons } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';

const { width } = Dimensions.get('window');

const DAILY_STATS = {
  totalEarnings: 1240,
  rides: 8,
  onlineTime: '5h 30m',
  cashCollected: 450,
  onlinePayments: 790,
  history: [
    { id: '1', time: '04:30 PM', ride: 'Tower Chowk → Railway Station', amount: 60, type: 'cash' },
    { id: '2', time: '03:15 PM', ride: 'Nehru Park → GMC Hospital', amount: 45, type: 'online' },
    { id: '3', time: '01:00 PM', ride: 'Bus Stand → Ratanlal Plots', amount: 80, type: 'online' },
    { id: '4', time: '11:45 AM', ride: 'Tajnapeth → Tapadia Nagar', amount: 120, type: 'cash' },
    { id: '5', time: '09:30 AM', ride: 'Geeta Nagar → Shivaji College', amount: 75, type: 'online' },
  ]
};

const WEEKLY_STATS = {
  totalEarnings: 8450,
  rides: 54,
  onlineTime: '38h 15m',
  cashCollected: 3100,
  onlinePayments: 5350,
  history: [
    { id: '1', time: 'Today', ride: '8 Rides', amount: 1240, type: 'mixed' },
    { id: '2', time: 'Yesterday', ride: '12 Rides', amount: 1850, type: 'mixed' },
    { id: '3', time: 'Mon, 08 Apr', ride: '10 Rides', amount: 1560, type: 'mixed' },
    { id: '4', time: 'Sun, 07 Apr', ride: '15 Rides', amount: 2400, type: 'mixed' },
    { id: '5', time: 'Sat, 06 Apr', ride: '9 Rides', amount: 1400, type: 'mixed' },
  ]
};

export const DriverEarningsScreen = ({ navigation }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const [viewMode, setViewMode] = useState('daily');

  const stats = viewMode === 'daily' ? DAILY_STATS : WEEKLY_STATS;

  // Simple hardcoded bar chart heights based on weekly data
  const chartBars = [
    { day: 'Mon', h: 0.6, val: 1560 },
    { day: 'Tue', h: 0.8, val: 1850 },
    { day: 'Wed', h: 0.5, val: 1240 },
    { day: 'Thu', h: 0, val: 0 },
    { day: 'Fri', h: 0, val: 0 },
    { day: 'Sat', h: 0.6, val: 1400 },
    { day: 'Sun', h: 1.0, val: 2400 },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header elevated style={{ backgroundColor: theme.colors.background }}>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Earnings" titleStyle={{ fontWeight: '700' }} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={{ paddingBottom: (insets.bottom || 16) + 24 }}>
        
        {/* Toggle */}
        <View style={styles.toggleContainer}>
          <SegmentedButtons
            value={viewMode}
            onValueChange={setViewMode}
            buttons={[
              { value: 'daily', label: 'Today' },
              { value: 'weekly', label: 'This Week' },
            ]}
            style={styles.segmentedCtrl}
          />
        </View>

        {/* Hero Earnings */}
        <View style={styles.heroSummary}>
          <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 4 }}>
            {viewMode === 'daily' ? 'TOTAL EARNINGS TODAY' : 'TOTAL EARNINGS THIS WEEK'}
          </Text>
          <Text variant="displayMedium" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>
            ₹{stats.totalEarnings}
          </Text>
          
          <View style={styles.heroStatsRow}>
            <View style={styles.heroStatItem}>
              <Icon source="car-side" size={20} color={theme.colors.tertiary} />
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700', marginTop: 4 }}>{stats.rides}</Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Rides</Text>
            </View>
            <View style={[styles.vertDivider, { backgroundColor: theme.colors.outlineVariant }]} />
            <View style={styles.heroStatItem}>
              <Icon source="clock-outline" size={20} color={theme.colors.secondary} />
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700', marginTop: 4 }}>{stats.onlineTime}</Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Online Rate</Text>
            </View>
          </View>
        </View>

        {/* Weekly Chart (only show in weekly) */}
        {viewMode === 'weekly' && (
          <Surface style={[styles.chartCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
            <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700', marginBottom: appStyles.spacing.md }}>
              Earnings Breakdown
            </Text>
            <View style={styles.chartContainer}>
              {chartBars.map((bar, i) => (
                <View key={i} style={styles.chartCol}>
                  <View style={styles.barWrap}>
                    <View style={[
                        styles.barFill, 
                        { 
                          height: `${bar.h * 100}%`, 
                          backgroundColor: bar.day === 'Wed' ? theme.colors.tertiary : theme.colors.primaryContainer
                        }
                      ]} 
                    />
                  </View>
                  <Text variant="labelSmall" style={{ color: bar.day === 'Wed' ? theme.colors.tertiary : theme.colors.onSurfaceVariant, marginTop: 8 }}>
                    {bar.day}
                  </Text>
                </View>
              ))}
            </View>
          </Surface>
        )}

        {/* Breakdowns */}
        <View style={styles.breakdownContainer}>
          <Surface style={[styles.breakdownCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
            <View style={styles.breakRow}>
              <View style={styles.breakIconWrap}>
                <Icon source="cash" size={24} color={theme.colors.tertiary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>Cash Collected</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Keep to yourself</Text>
              </View>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>₹{stats.cashCollected}</Text>
            </View>

            <Divider style={{ marginVertical: appStyles.spacing.sm, marginHorizontal: appStyles.spacing.md }} />
            
            <View style={styles.breakRow}>
              <View style={styles.breakIconWrap}>
                <Icon source="bank" size={24} color={theme.colors.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>Platform/Online</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Settled weekly</Text>
              </View>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>₹{stats.onlinePayments}</Text>
            </View>
          </Surface>
        </View>

        {/* History */}
        <Text variant="titleMedium" style={styles.sectionTitle}>
          {viewMode === 'daily' ? 'Trip History' : 'Daily Summary'}
        </Text>
        
        <View style={styles.historyList}>
          {stats.history.map((item, index) => (
            <React.Fragment key={item.id}>
              <View style={styles.historyRow}>
                <View style={[styles.historyIconBg, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <Icon source={viewMode === 'daily' ? 'car-side' : 'calendar'} size={20} color={theme.colors.onSurfaceVariant} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>{item.ride}</Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{item.time}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '700' }}>₹{item.amount}</Text>
                  <Text variant="labelSmall" style={{ color: item.type === 'cash' ? theme.colors.tertiary : theme.colors.onSurfaceVariant }}>
                    {item.type === 'cash' ? 'Cash' : item.type === 'online' ? 'Online' : 'Mixed'}
                  </Text>
                </View>
              </View>
              {index < stats.history.length - 1 && <Divider style={{ marginLeft: 56 }} />}
            </React.Fragment>
          ))}
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  toggleContainer: { padding: appStyles.spacing.md },
  segmentedCtrl: { backgroundColor: 'transparent' },
  heroSummary: {
    alignItems: 'center',
    paddingVertical: appStyles.spacing.md,
    paddingHorizontal: appStyles.spacing.lg,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: appStyles.spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 16,
    padding: appStyles.spacing.md,
    width: '100%',
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  vertDivider: { width: 1, height: 40 },
  chartCard: {
    margin: appStyles.spacing.md,
    padding: appStyles.spacing.lg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  chartContainer: {
    flexDirection: 'row',
    height: 120,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  chartCol: { alignItems: 'center', width: 32 },
  barWrap: { height: 100, width: 24, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 12, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 12 },
  breakdownContainer: { paddingHorizontal: appStyles.spacing.md, marginBottom: appStyles.spacing.lg },
  breakdownCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    paddingVertical: appStyles.spacing.sm,
  },
  breakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: appStyles.spacing.md,
    gap: appStyles.spacing.md,
  },
  breakIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.03)',
    justifyContent: 'center', alignItems: 'center',
  },
  sectionTitle: {
    paddingHorizontal: appStyles.spacing.md,
    fontWeight: '700',
    marginBottom: appStyles.spacing.sm,
  },
  historyList: { paddingBottom: appStyles.spacing.lg },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: appStyles.spacing.md,
    paddingVertical: appStyles.spacing.md,
    gap: appStyles.spacing.md,
  },
  historyIconBg: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
});
