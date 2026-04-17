import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserRole = 'passenger' | 'driver' | null;

export interface UserProfile {
  id: string;
  phone: string;
  name?: string;
  vehicleType?: 'bike' | 'auto' | 'cab';
  vehicle?: {
    brand: string;
    model: string;
    color: string;
    plateNumber: string;
  };
}

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  role: UserRole;
  setAuth: (token: string, user: UserProfile) => void;
  setRole: (role: UserRole) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      role: null,
      setAuth: (token, user) => set({ token, user }),
      setRole: (role) => set({ role }),
      logout: () => set({ token: null, user: null, role: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
