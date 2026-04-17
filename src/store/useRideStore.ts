import { create } from 'zustand';

export type RideStatus = 
  | 'idle' 
  | 'searching' 
  | 'accepted' 
  | 'arriving' 
  | 'arrived' 
  | 'ongoing' 
  | 'completed' 
  | 'cancelled';

interface DriverDetails {
  name: string;
  rating: number;
  vehicleInfo: string;
  plateNumber: string;
  phone: string;
}

interface RideState {
  currentRideId: string | null;
  pickupLocation: { latitude: number; longitude: number; name: string } | null;
  dropOffLocation: { latitude: number; longitude: number; name: string } | null;
  driverLocation: { latitude: number; longitude: number } | null;
  status: RideStatus;
  driverDetails: DriverDetails | null;
  
  // Actions
  setRideId: (id: string | null) => void;
  setSearchLocations: (pickup: any, dropOff: any) => void;
  setRideStatus: (status: RideStatus) => void;
  setDriverDetails: (details: DriverDetails | null) => void;
  updateDriverLocation: (lat: number, lng: number) => void;
  resetRide: () => void;
}

export const useRideStore = create<RideState>((set) => ({
  currentRideId: null,
  pickupLocation: null,
  dropOffLocation: null,
  driverLocation: null,
  status: 'idle',
  driverDetails: null,

  setRideId: (id) => set({ currentRideId: id }),
  setSearchLocations: (pickup, dropOff) => set({ pickupLocation: pickup, dropOffLocation: dropOff }),
  setRideStatus: (status) => set({ status }),
  setDriverDetails: (details) => set({ driverDetails: details }),
  updateDriverLocation: (lat, lng) => set({ driverLocation: { latitude: lat, longitude: lng } }),
  resetRide: () => set({ 
    currentRideId: null, 
    pickupLocation: null, 
    dropOffLocation: null, 
    driverLocation: null, 
    status: 'idle',
    driverDetails: null 
  }),
}));
