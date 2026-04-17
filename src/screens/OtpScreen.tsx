import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, TextInput as RNTextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Appbar, Button, useTheme, Surface } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { appStyles } from '../theme';
import { AuthService } from '../services/auth';
import { useAuthStore } from '../store/useAuthStore';

export const OtpScreen = ({ navigation, route }: any) => {
  const theme = useTheme<MD3Theme>();
  const insets = useSafeAreaInsets();
  const { phoneNumber, provider } = route.params || { phoneNumber: '9876543210', provider: 'dev' };
  
  const setAuth = useAuthStore(state => state.setAuth);
  
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [isLoading, setIsLoading] = useState(false);
  const inputRefs = useRef<Array<RNTextInput | null>>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const verifyOtp = async () => {
    const otpString = otp.join('');
    try {
      setIsLoading(true);
      const { token, user } = await AuthService.verifyOtp(provider, phoneNumber, otpString);
      
      if (token && user) {
        setAuth(token, { id: user.id || 'unknown-id', phone: phoneNumber });
        // The AppNavigator will automatically unmount this screen once token is stored
      } else {
         throw new Error("Missing auth token from provider");
      }
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Invalid OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const isComplete = otp.every(digit => digit !== '');

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Appbar.Header style={{ backgroundColor: theme.colors.background }}>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
      </Appbar.Header>

      <View style={[styles.content, { paddingBottom: insets.bottom || appStyles.spacing.lg }]}>
        <Text variant="headlineMedium" style={{ color: theme.colors.onBackground, fontWeight: '800', marginBottom: appStyles.spacing.xs }}>
          Verify OTP
        </Text>
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginBottom: appStyles.spacing.xxl }}>
          We sent a 6-digit code to {phoneNumber}
        </Text>

        {/* OTP Inputs */}
        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <Surface
              key={index}
              style={[
                styles.otpBox, 
                { 
                  backgroundColor: digit ? theme.colors.primaryContainer : theme.colors.surface,
                  borderColor: digit ? theme.colors.primary : theme.colors.outline,
                }
              ]} 
              elevation={0}
            >
              <RNTextInput
                ref={ref => { inputRefs.current[index] = ref; }}
                value={digit}
                onChangeText={(val) => handleOtpChange(val, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                style={[styles.otpInput, { color: theme.colors.onSurface }]}
                selectionColor={theme.colors.primary}
                autoFocus={index === 0}
                editable={!isLoading}
              />
            </Surface>
          ))}
        </View>

        <View style={styles.resendRow}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Didn't receive code?{' '}
          </Text>
          <Text
            variant="titleMedium"
            style={{ 
              color: timer === 0 ? theme.colors.primary : theme.colors.outline, 
              fontWeight: '700' 
            }}
            onPress={timer === 0 ? () => setTimer(30) : undefined}
          >
            {timer > 0 ? `Resend in ${timer}s` : 'Resend Now'}
          </Text>
        </View>

        <View style={{ flex: 1 }} />

        <Button
          mode="contained"
          onPress={verifyOtp}
          disabled={!isComplete || isLoading}
          loading={isLoading}
          contentStyle={{ height: 56 }}
          labelStyle={{ fontSize: 16, fontWeight: '700', letterSpacing: 0.5 }}
          style={{ borderRadius: theme.roundness }}
          buttonColor={theme.colors.primary}
          textColor={theme.colors.onPrimary}
          icon={!isLoading ? "check-circle" : undefined}
        >
          Verify & Login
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
    paddingTop: appStyles.spacing.md,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: appStyles.spacing.xl,
    gap: appStyles.spacing.xs,
  },
  otpBox: {
    flex: 1,
    aspectRatio: 0.9,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpInput: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
    height: '100%',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
