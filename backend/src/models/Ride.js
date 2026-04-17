const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    riderId: {
      type: String,
      required: true,
      index: true,
    },
    driverId: {
      type: String,
      default: null,
      index: true,
    },
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'cab'],
      required: true,
    },
    pickupLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
      name: {
        type: String,
        default: 'Pickup',
      },
    },
    dropOffLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
      name: {
        type: String,
        default: 'Drop-off',
      },
    },
    fare: {
      type: Number,
      required: true,
    },
    distance: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: [
        'requested',   // Passenger requested, searching for driver
        'accepted',    // Driver accepted the ride
        'arriving',    // Driver is heading to pickup
        'arrived',     // Driver arrived at pickup
        'in_progress', // Trip is ongoing
        'completed',   // Trip completed
        'cancelled',   // Ride was cancelled
      ],
      default: 'requested',
    },
    // Passenger info snapshot for the driver
    passengerName: {
      type: String,
      default: 'Passenger',
    },
    passengerRating: {
      type: Number,
      default: 5.0,
    },
    // Driver info snapshot for the passenger
    driverName: {
      type: String,
      default: '',
    },
    driverRating: {
      type: Number,
      default: 5.0,
    },
    driverVehicle: {
      brand: { type: String, default: '' },
      model: { type: String, default: '' },
      color: { type: String, default: '' },
      plateNumber: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

rideSchema.index({ 'pickupLocation': '2dsphere' });

module.exports = mongoose.model('Ride', rideSchema);
