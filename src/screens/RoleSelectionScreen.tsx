import React from 'react';
import { View, StyleSheet, ImageBackground } from 'react-native';
import { Button, Text, Surface, Icon, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appStyles } from '../theme';
import { useAuthStore } from '../store/useAuthStore';
import { registerUser } from '../services/api';

export const RoleSelectionScreen = ({ navigation }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { user, setRole } = useAuthStore();

  const handleSetRole = async (role: 'passenger' | 'driver') => {
    if (user?.id) {
      try {
        await registerUser({
          authId: user.id,
          phone: user.phone,
          role,
        });
        setRole(role);
      } catch (err) {
        console.error('Failed to register role on backend:', err);
        // Fallback: still set role locally so user isn't blocked, 
        // but real-time features might fail.
        setRole(role);
      }
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Top Decorative Strip */}
      <View style={[styles.topDecor, { backgroundColor: theme.colors.secondary }]}>
        <View style={styles.decorPattern}>
          <View style={[styles.decorCircle, { backgroundColor: 'rgba(255,255,255,0.15)' }]} />
          <View style={[styles.decorCircleSm, { backgroundColor: 'rgba(255,255,255,0.1)' }]} />
        </View>
      </View>

      <View style={[styles.content, { paddingTop: insets.top + 80 }]}>
        {/* Logo & Branding */}
        <View style={styles.brandContainer}>
          <Surface style={[styles.logoBg, { backgroundColor: theme.colors.primary }]} elevation={4}>
            <Icon source="taxi" size={40} color={theme.colors.secondary} />
          </Surface>
          <Text variant="headlineLarge" style={[styles.title, { color: theme.colors.onBackground }]}>
            Chalo Akola
          </Text>
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
            Your short-distance travel partner.{'\n'}Bikes · Autos · Cabs
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            onPress={() => handleSetRole('passenger')}
            icon="account-arrow-right"
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
            style={[styles.mainButton, { borderRadius: theme.roundness }]}
            buttonColor={theme.colors.primary}
            textColor={theme.colors.onPrimary}
          >
            Continue as Passenger
          </Button>

          <Button
            mode="outlined"
            onPress={() => handleSetRole('driver')}
            icon="steering"
            contentStyle={styles.buttonContent}
            labelStyle={styles.outlineButtonLabel}
            style={[styles.outlineButton, { borderRadius: theme.roundness, borderColor: theme.colors.outline }]}
            textColor={theme.colors.onSurface}
          >
            Login as Driver (Captain)
          </Button>
        </View>

        {/* Footer */}
        <Text variant="labelSmall" style={[styles.footer, { color: theme.colors.onSurfaceVariant }]}>
          By continuing, you agree to our Terms & Privacy Policy
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topDecor: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  decorPattern: {
    flex: 1,
    position: 'relative',
  },
  decorCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -60,
    right: -40,
  },
  decorCircleSm: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -20,
    left: -30,
  },
  content: {
    flex: 1,
    paddingHorizontal: appStyles.spacing.xl,
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: appStyles.spacing.xxl + 16,
  },
  logoBg: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: appStyles.spacing.lg,
  },
  title: {
    fontWeight: '800',
    marginBottom: appStyles.spacing.sm,
    letterSpacing: -0.5,
  },
  buttonContainer: {
    width: '100%',
    gap: appStyles.spacing.md,
  },
  mainButton: {
    // uses theme.roundness via style prop above
  },
  buttonContent: {
    height: 56,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  outlineButton: {
    borderWidth: 1.5,
  },
  outlineButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    marginTop: appStyles.spacing.xxl,
    opacity: 0.6,
  },
});
