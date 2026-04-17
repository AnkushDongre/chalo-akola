require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Ride = require('./models/Ride');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chaloakola';

const users = [
  {
    authId: 'admin_001',
    phone: '0000000000',
    name: 'Pratik Admin',
    role: 'admin',
    location: { type: 'Point', coordinates: [77.0082, 20.7002] }
  },
  {
    authId: 'pass_001',
    phone: '9876543210',
    name: 'Amit Kumar',
    role: 'passenger',
    location: { type: 'Point', coordinates: [77.0082, 20.7002] }
  },
  {
    authId: 'pass_002',
    phone: '9876543211',
    name: 'Sneha Patil',
    role: 'passenger',
    location: { type: 'Point', coordinates: [77.0020, 20.7090] }
  },
  {
    authId: 'priv_001',
    phone: '8888888888',
    name: 'Ramesh Patil',
    role: 'driver',
    vehicleType: 'auto',
    vehicle: {
      brand: 'Bajaj',
      model: 'RE Compact',
      color: 'Yellow-Black',
      plateNumber: 'MH 30 AB 4521',
      year: '2022'
    },
    isOnline: true,
    rating: 4.8,
    totalTrips: 1230,
    location: { type: 'Point', coordinates: [77.0050, 20.7035] }
  },
  {
    authId: 'priv_002',
    phone: '8888888889',
    name: 'Suresh Rao',
    role: 'driver',
    vehicleType: 'bike',
    vehicle: {
      brand: 'Honda',
      model: 'Activa 6G',
      color: 'Matte Blue',
      plateNumber: 'MH 30 XY 1234',
      year: '2023'
    },
    isOnline: true,
    rating: 4.9,
    totalTrips: 450,
    location: { type: 'Point', coordinates: [77.0120, 20.7030] }
  },
  {
    authId: 'priv_003',
    phone: '8888888890',
    name: 'Vijay Singh',
    role: 'driver',
    vehicleType: 'cab',
    vehicle: {
      brand: 'Maruti Suzuki',
      model: 'Swift Dzire',
      color: 'White',
      plateNumber: 'MH 30 BT 9999',
      year: '2021'
    },
    isOnline: false,
    rating: 4.7,
    totalTrips: 890,
    location: { type: 'Point', coordinates: [77.0150, 20.7100] }
  }
];

const rides = [
  {
    riderId: 'pass_001',
    driverId: 'priv_001',
    vehicleType: 'auto',
    pickupLocation: { type: 'Point', coordinates: [77.0082, 20.7002], name: 'Tower Chowk' },
    dropOffLocation: { type: 'Point', coordinates: [77.0170, 20.7050], name: 'Akola Junction' },
    fare: 60,
    distance: '2.5 km',
    status: 'completed',
    passengerName: 'Amit Kumar',
    driverName: 'Ramesh Patil',
    driverVehicleInfo: 'Bajaj RE Auto',
    driverPlateNumber: 'MH 30 AB 4521'
  },
  {
    riderId: 'pass_002',
    driverId: 'priv_002',
    vehicleType: 'bike',
    pickupLocation: { type: 'Point', coordinates: [77.0020, 20.7090], name: 'Nehru Park' },
    dropOffLocation: { type: 'Point', coordinates: [77.0155, 20.7123], name: 'GMC Hospital' },
    fare: 45,
    distance: '1.8 km',
    status: 'completed',
    passengerName: 'Sneha Patil',
    driverName: 'Suresh Rao',
    driverVehicleInfo: 'Honda Activa',
    driverPlateNumber: 'MH 30 XY 1234'
  }
];

const seedDB = async () => {
  try {
    console.log('⏳ Seeding database...');
    await mongoose.connect(MONGODB_URI);
    
    // Clear existing data
    await User.deleteMany({});
    await Ride.deleteMany({});
    
    // Insert new data
    await User.insertMany(users);
    await Ride.insertMany(rides);
    
    console.log('✅ Database seeded successfully!');
    console.log(`- Created ${users.length} users`);
    console.log(`- Created ${rides.length} rides`);
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding database:', err);
    process.exit(1);
  }
};

seedDB();
