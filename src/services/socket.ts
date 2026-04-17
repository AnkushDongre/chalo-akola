import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';

// Machine's LAN IP for WiFi-connected devices.
// USB-connected devices use adb reverse tcp:5000 tcp:5000
const LAN_IP = '10.222.148.15';

// URLs to try in order: localhost first (fast for USB), then LAN IP (for WiFi)
const SERVER_URLS = Platform.OS === 'android'
  ? [`http://localhost:5000`, `http://${LAN_IP}:5000`]
  : ['http://localhost:5000'];

class SocketService {
  private socket: Socket | null = null;
  private serverUrl: string = SERVER_URLS[0];
  private urlIndex: number = 0;

  connect(): Socket {
    if (this.socket?.connected) return this.socket;

    this.serverUrl = SERVER_URLS[this.urlIndex];
    console.log(`🔌 Trying Socket URL: ${this.serverUrl}`);

    this.socket = io(this.serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 1500,
      timeout: 4000,
    });

    this.socket.on('connect', () => {
      console.log('🔌 Socket connected:', this.socket?.id, 'via', this.serverUrl);
    });

    this.socket.on('connect_error', (err: any) => {
      console.warn('🔌 Socket connection error:', err.message, 'on', this.serverUrl);
    });

    // If first URL fails after all retries, try next URL
    this.socket.io.on('reconnect_failed', () => {
      if (this.urlIndex < SERVER_URLS.length - 1) {
        console.log('🔌 Switching to next server URL...');
        this.urlIndex++;
        this.socket?.disconnect();
        this.socket = null;
        this.connect();
      }
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log('🔌 Socket disconnected:', reason);
    });

    return this.socket;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // ── Driver Events ──────────────────────────────────────────────────────

  driverGoOnline(authId: string, lng: number, lat: number): void {
    this.socket?.emit('driver_online', { authId, lng, lat });
  }

  driverGoOffline(authId: string): void {
    this.socket?.emit('driver_offline', { authId });
  }

  updateDriverLocation(authId: string, lng: number, lat: number): void {
    this.socket?.emit('driver_location_update', { authId, lng, lat });
  }

  acceptRide(data: {
    rideId: string;
    driverId: string;
    driverName: string;
    driverRating: number;
    driverVehicle: {
      brand: string;
      model: string;
      color: string;
      plateNumber: string;
    };
  }): void {
    this.socket?.emit('accept_ride', data);
  }

  declineRide(rideId: string, driverId: string): void {
    this.socket?.emit('decline_ride', { rideId, driverId });
  }

  updateRideStatus(rideId: string, status: string): void {
    this.socket?.emit('update_ride_status', { rideId, status });
  }

  // ── Rider Events ──────────────────────────────────────────────────────

  riderGoOnline(authId: string): void {
    this.socket?.emit('rider_online', { authId });
  }

  requestRide(data: {
    riderId: string;
    passengerName: string;
    passengerRating: number;
    vehicleType: string;
    pickupCoords: [number, number];
    pickupName: string;
    dropOffCoords: [number, number];
    dropOffName: string;
    fare: number;
    distance: string;
  }): void {
    this.socket?.emit('request_ride', data);
  }

  cancelRide(rideId: string, cancelledBy: string): void {
    this.socket?.emit('cancel_ride', { rideId, cancelledBy });
  }

  // ── Event Listeners ────────────────────────────────────────────────────

  onRideRequested(callback: (data: any) => void): void {
    this.socket?.on('ride_requested', callback);
  }

  onRideAccepted(callback: (data: any) => void): void {
    this.socket?.on('ride_accepted', callback);
  }

  onRideStatusUpdated(callback: (data: any) => void): void {
    this.socket?.on('ride_status_updated', callback);
  }

  onDriverLocationBroadcast(callback: (data: any) => void): void {
    this.socket?.on('driver_location_broadcast', callback);
  }

  onRideSearching(callback: (data: any) => void): void {
    this.socket?.on('ride_searching', callback);
  }

  onNoDriversAvailable(callback: (data: any) => void): void {
    this.socket?.on('no_drivers_available', callback);
  }

  onRideCancelled(callback: (data: any) => void): void {
    this.socket?.on('ride_cancelled', callback);
  }

  onRideError(callback: (data: any) => void): void {
    this.socket?.on('ride_error', callback);
  }

  // Remove listeners
  removeAllListeners(): void {
    this.socket?.removeAllListeners();
  }
}

export const socketService = new SocketService();
