import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Surface, TextInput, Button, Icon, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { AuthService } from '../services/auth';

export const LoginScreen = ({ navigation }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleContinue = async () => {
    if (phoneNumber.length >= 10) {
      setIsLoading(true);
      try {
        const fullPhone = `+91${phoneNumber}`;
        const { provider, data } = await AuthService.requestOtp(fullPhone);
        
        // Pass info to OTP Screen
        navigation.navigate('OtpVerification', { 
          phoneNumber: fullPhone,
          provider,
        });
      } catch (err: any) {
        Alert.alert('Login Failed', err.message || 'Could not send OTP.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.content, { paddingTop: insets.top + 60, paddingBottom: insets.bottom || appStyles.spacing.lg }]}>
        
        {/* Branding */}
        <Surface style={[styles.logoBg, { backgroundColor: theme.colors.primaryContainer }]} elevation={0}>
          <Icon source="taxi" size={48} color={theme.colors.primary} />
        </Surface>
        
        <Text variant="displaySmall" style={{ color: theme.colors.onBackground, fontWeight: '800', marginBottom: appStyles.spacing.xs }}>
          Chalo Akola
        </Text>
        <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: appStyles.spacing.xxl }}>
          Enter your mobile number to get started
        </Text>

        {/* Input */}
        <View style={styles.inputContainer}>
          <Surface style={[styles.prefixSurface, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
            <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant, fontWeight: '700' }}>+91</Text>
          </Surface>
          <TextInput
            mode="outlined"
            placeholder="Mobile Number"
            value={phoneNumber}
            onChangeText={text => setPhoneNumber(text.replace(/[^0-9]/g, '').slice(0, 10))}
            keyboardType="phone-pad"
            style={styles.input}
            outlineStyle={{ borderRadius: 12, borderColor: theme.colors.outline }}
            activeOutlineColor={theme.colors.primary}
            maxLength={10}
            autoFocus
            disabled={isLoading}
          />
        </View>

        <View style={{ flex: 1 }} />

        {/* Action */}
        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginBottom: appStyles.spacing.md }}>
          By continuing, you agree to our Terms of Service & Privacy Policy
        </Text>
        <Button
          mode="contained"
          onPress={handleContinue}
          disabled={phoneNumber.length < 10 || isLoading}
          loading={isLoading}
          contentStyle={{ height: 56 }}
          labelStyle={{ fontSize: 16, fontWeight: '700', letterSpacing: 0.5 }}
          style={{ borderRadius: theme.roundness }}
          buttonColor={theme.colors.primary}
          textColor={theme.colors.onPrimary}
          icon={!isLoading ? "arrow-right" : undefined}
        >
          Continue
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: appStyles.spacing.xl,
  },
  logoBg: {
    width: 80, height: 80,
    borderRadius: 24,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: appStyles.spacing.xl,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: appStyles.spacing.sm,
    alignItems: 'center',
  },
  prefixSurface: {
    height: 52,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: appStyles.spacing.md,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6, // alignment fix with paper input
  },
  input: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
