import { supabase } from './supabase';

export class AuthService {
  /**
   * Request OTP via Supabase Auth
   */
  static async requestOtp(phone: string) {
    // Developer Mode Hook (bypasses actual OTP)
    const devPhones = ['+910000000000', '+919876543210', '+919876543211', '+918888888888', '+918888888889', '+918888888890'];
    if (devPhones.includes(phone) || phone === '+910000000000') {
      console.log('Developer Mode enabled for OTP request: ', phone);
      return { provider: 'dev' as const, data: { mock: true } };
    }

    // Supabase OTP
    const { data, error } = await supabase.auth.signInWithOtp({ phone });

    if (error) {
      throw new Error(error.message || 'Failed to send OTP');
    }

    return { provider: 'supabase' as const, data };
  }

  /**
   * Verify OTP using Supabase or Dev mode
   */
  static async verifyOtp(
    provider: 'supabase' | 'dev',
    phone: string,
    otp: string,
  ) {
    if (provider === 'dev') {
      if (otp === '000000') {
        const seedUserMap: Record<string, string> = {
          '+910000000000': 'admin_001',
          '+919876543210': 'pass_001',
          '+919876543211': 'pass_002',
          '+918888888888': 'priv_001',
          '+918888888889': 'priv_002',
          '+918888888890': 'priv_003',
        };
        const userId = seedUserMap[phone] || `dev-user-${Date.now()}`;
        
        return {
          token: `dev-token-${userId}`,
          user: { id: userId, phone },
          provider,
        };
      }
      throw new Error('Invalid Dev OTP. Use 000000');
    }

    // Supabase verification
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token: otp,
      type: 'sms',
    });
    if (error) throw error;
    return {
      token: data.session?.access_token,
      user: data.user,
      provider,
    };
  }
}
