import axios from 'axios';
import { Platform } from 'react-native';

// Machine's LAN IP for WiFi-connected devices
const LAN_IP = '10.222.148.15';

const getBaseUrl = (): string => {
  if (Platform.OS === 'android') {
    // localhost works for USB devices via adb reverse
    // LAN IP works for WiFi devices
    // Try localhost first; API calls will fallback naturally via axios interceptor
    return `http://localhost:5000`;
  }
  return 'http://localhost:5000';
};

const api = axios.create({
  baseURL: `${getBaseUrl()}/api`,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Retry interceptor: if localhost fails, try LAN IP
api.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  if (
    Platform.OS === 'android' &&
    !config._retried &&
    error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')
  ) {
    config._retried = true;
    config.baseURL = `http://${LAN_IP}:5000/api`;
    return api.request(config);
  }
  return Promise.reject(error);
});

// ── User APIs ────────────────────────────────────────────────────────────────

export const registerUser = async (data: {
  authId: string;
  phone: string;
  name?: string;
  role: 'passenger' | 'driver';
  vehicleType?: string;
}) => {
  const res = await api.post('/users/register', data);
  return res.data;
};

export const getUserProfile = async (authId: string) => {
  const res = await api.get(`/users/${authId}`);
  return res.data;
};

// ── Driver APIs ──────────────────────────────────────────────────────────────

export const getNearbyDrivers = async (
  lng: number,
  lat: number,
  maxDistance = 5000,
  vehicleType?: string
) => {
  const params: any = { lng, lat, maxDistance };
  if (vehicleType) params.vehicleType = vehicleType;
  const res = await api.get('/drivers/nearby', { params });
  return res.data;
};

// ── Ride APIs ────────────────────────────────────────────────────────────────

export const getRideHistory = async (authId: string) => {
  const res = await api.get(`/rides/history/${authId}`);
  return res.data;
};

export const getActiveRide = async (authId: string) => {
  const res = await api.get(`/rides/active/${authId}`);
  return res.data;
};

// ── Health ────────────────────────────────────────────────────────────────────

export const checkHealth = async () => {
  const res = await api.get('/health');
  return res.data;
};

export default api;
