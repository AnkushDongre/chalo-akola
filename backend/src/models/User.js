const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    // Link to Supabase/Firebase auth ID
    authId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['passenger', 'driver', 'admin'],
      required: true,
    },
    // Driver-specific fields
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'cab'],
      default: null,
    },
    vehicle: {
      brand: { type: String, default: '' },
      model: { type: String, default: '' },
      color: { type: String, default: '' },
      plateNumber: { type: String, default: '' },
      year: { type: String, default: '' },
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: 5.0,
    },
    totalTrips: {
      type: Number,
      default: 0,
    },
    // GeoJSON location — used for geospatial $near queries
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },
    socketId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// 2dsphere index enables MongoDB $near geospatial queries
userSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('User', userSchema);
