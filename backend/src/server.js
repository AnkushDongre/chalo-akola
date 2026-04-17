const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const User = require('./models/User');
const Ride = require('./models/Ride');

// ─── Express Setup ───────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// ─── MongoDB Connection ─────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chaloakola';
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected:', MONGODB_URI))
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

// ─── REST API Routes ────────────────────────────────────────────────────────

// Register or update user profile after auth
app.post('/api/users/register', async (req, res) => {
  try {
    const { authId, phone, name, role, vehicleType, vehicle } = req.body;
    if (!authId || !phone || !role) {
      return res.status(400).json({ error: 'authId, phone, and role are required' });
    }

    let user = await User.findOne({ authId });
    if (user) {
      user.phone = phone;
      user.name = name || user.name;
      user.role = role;
      if (vehicleType) user.vehicleType = vehicleType;
      if (vehicle) user.vehicle = { ...user.vehicle, ...vehicle };
      await user.save();
    } else {
      user = await User.create({ authId, phone, name, role, vehicleType, vehicle });
    }

    return res.json({ success: true, user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// Get user profile
app.get('/api/users/:authId', async (req, res) => {
  try {
    const user = await User.findOne({ authId: req.params.authId });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Get nearby online drivers (for passenger app to show on map)
app.get('/api/drivers/nearby', async (req, res) => {
  try {
    const { lng, lat, maxDistance = 5000, vehicleType } = req.query;
    if (!lng || !lat) {
      return res.status(400).json({ error: 'lng and lat query params are required' });
    }

    const query = {
      role: 'driver',
      isOnline: true,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(maxDistance), // meters
        },
      },
    };

    if (vehicleType) query.vehicleType = vehicleType;

    const drivers = await User.find(query).limit(20).select(
      'name phone vehicleType vehicle rating totalTrips location isOnline'
    );

    return res.json({ drivers });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Get ride history
app.get('/api/rides/history/:authId', async (req, res) => {
  try {
    const rides = await Ride.find({
      $or: [
        { riderId: req.params.authId },
        { driverId: req.params.authId },
      ],
      status: { $in: ['completed', 'cancelled'] },
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({ rides });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Get active ride
app.get('/api/rides/active/:authId', async (req, res) => {
  try {
    const ride = await Ride.findOne({
      $or: [
        { riderId: req.params.authId },
        { driverId: req.params.authId },
      ],
      status: { $nin: ['completed', 'cancelled'] },
    });

    return res.json({ ride });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ─── Socket.IO Real-Time Events ─────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // ── Driver goes online / registers socket ──────────────────────────────
  socket.on('driver_online', async (data) => {
    try {
      const { authId, lng, lat } = data;
      await User.findOneAndUpdate(
        { authId },
        {
          isOnline: true,
          socketId: socket.id,
          location: {
            type: 'Point',
            coordinates: [lng, lat],
          },
        }
      );
      socket.join(`driver_${authId}`);
      console.log(`🟢 Driver online: ${authId} at [${lng}, ${lat}]`);
    } catch (err) {
      console.error('driver_online error:', err.message);
    }
  });

  // ── Driver goes offline ────────────────────────────────────────────────
  socket.on('driver_offline', async (data) => {
    try {
      const { authId } = data;
      await User.findOneAndUpdate({ authId }, { isOnline: false, socketId: null });
      socket.leave(`driver_${authId}`);
      console.log(`🔴 Driver offline: ${authId}`);
    } catch (err) {
      console.error('driver_offline error:', err.message);
    }
  });

  // ── Driver location update (continuous GPS stream) ─────────────────────
  socket.on('driver_location_update', async (data) => {
    try {
      const { authId, lng, lat } = data;
      await User.findOneAndUpdate(
        { authId },
        {
          location: { type: 'Point', coordinates: [lng, lat] },
          socketId: socket.id,
        }
      );

      // If driver has an active ride, broadcast location to the rider
      const activeRide = await Ride.findOne({
        driverId: authId,
        status: { $in: ['accepted', 'arriving', 'arrived', 'in_progress'] },
      });

      if (activeRide) {
        io.to(`rider_${activeRide.riderId}`).emit('driver_location_broadcast', {
          rideId: activeRide._id,
          lng,
          lat,
        });
      }
    } catch (err) {
      console.error('driver_location_update error:', err.message);
    }
  });

  // ── Passenger joins their room ─────────────────────────────────────────
  socket.on('rider_online', (data) => {
    const { authId } = data;
    socket.join(`rider_${authId}`);
    console.log(`👤 Rider online: ${authId}`);
  });

  // ── Passenger requests a ride ──────────────────────────────────────────
  socket.on('request_ride', async (data) => {
    try {
      const {
        riderId,
        passengerName,
        passengerRating,
        vehicleType,
        pickupCoords,   // [lng, lat]
        pickupName,
        dropOffCoords,  // [lng, lat]
        dropOffName,
        fare,
        distance,
      } = data;

      // 1. Create ride record
      const ride = await Ride.create({
        riderId,
        vehicleType,
        pickupLocation: {
          type: 'Point',
          coordinates: pickupCoords,
          name: pickupName || 'Pickup',
        },
        dropOffLocation: {
          type: 'Point',
          coordinates: dropOffCoords,
          name: dropOffName || 'Drop-off',
        },
        fare,
        distance: distance || '',
        passengerName: passengerName || 'Passenger',
        passengerRating: passengerRating || 5.0,
        status: 'requested',
      });

      console.log(`🚕 Ride requested: ${ride._id} by ${riderId}`);

      // 2. Find nearest online driver with matching vehicle type
      const nearbyDrivers = await User.find({
        role: 'driver',
        isOnline: true,
        vehicleType: vehicleType,
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: pickupCoords,
            },
            $maxDistance: 5000, // 5km radius
          },
        },
      }).limit(5);

      if (nearbyDrivers.length === 0) {
        // No drivers available
        socket.emit('no_drivers_available', { rideId: ride._id });
        ride.status = 'cancelled';
        await ride.save();
        console.log('❌ No drivers found nearby');
        return;
      }

      // 3. Send ride request to the nearest driver first
      const nearestDriver = nearbyDrivers[0];
      console.log(`📍 Nearest driver: ${nearestDriver.authId} (${nearestDriver.name})`);

      // Calculate rough distance from driver to pickup
      const driverLng = nearestDriver.location.coordinates[0];
      const driverLat = nearestDriver.location.coordinates[1];
      const distToPickup = Math.sqrt(
        Math.pow((driverLng - pickupCoords[0]) * 111, 2) +
        Math.pow((driverLat - pickupCoords[1]) * 111, 2)
      ).toFixed(1);

      const ridePayload = {
        rideId: ride._id,
        riderId,
        passengerName: ride.passengerName,
        passengerRating: ride.passengerRating,
        pickup: {
          name: pickupName,
          coords: pickupCoords,
        },
        dropoff: {
          name: dropOffName,
          coords: dropOffCoords,
        },
        vehicleType,
        fare,
        distance: `${distToPickup} km`,
      };

      // Emit to the nearest driver's socket
      if (nearestDriver.socketId) {
        io.to(nearestDriver.socketId).emit('ride_requested', ridePayload);
        console.log(`📤 Ride request sent to driver socket: ${nearestDriver.socketId}`);
      }

      // Also emit to driver room as fallback
      io.to(`driver_${nearestDriver.authId}`).emit('ride_requested', ridePayload);

      // Notify rider that we're searching
      socket.emit('ride_searching', {
        rideId: ride._id,
        driversFound: nearbyDrivers.length,
      });

    } catch (err) {
      console.error('request_ride error:', err);
      socket.emit('ride_error', { error: err.message });
    }
  });

  // ── Driver accepts a ride ──────────────────────────────────────────────
  socket.on('accept_ride', async (data) => {
    try {
      const { rideId, driverId, driverName, driverRating, driverVehicle } = data;

      const driver = await User.findOne({ authId: driverId });
      const vehicleSnapshot = driverVehicle || (driver ? driver.vehicle : {});

      const ride = await Ride.findByIdAndUpdate(
        rideId,
        {
          driverId,
          driverName: driverName || (driver ? driver.name : 'Driver'),
          driverRating: driverRating || (driver ? driver.rating : 5.0),
          driverVehicle: vehicleSnapshot,
          status: 'accepted',
        },
        { new: true }
      );

      if (!ride) {
        socket.emit('ride_error', { error: 'Ride not found' });
        return;
      }

      console.log(`✅ Ride ${rideId} accepted by ${driverId}`);

      // Notify the rider
      io.to(`rider_${ride.riderId}`).emit('ride_accepted', {
        rideId: ride._id,
        driverId,
        driverName: ride.driverName,
        driverRating: ride.driverRating,
        driverVehicle: ride.driverVehicle,
        driverLocation: driver ? driver.location.coordinates : null,
      });

      // Confirm to driver
      socket.emit('ride_accept_confirmed', { rideId: ride._id });

    } catch (err) {
      console.error('accept_ride error:', err);
      socket.emit('ride_error', { error: err.message });
    }
  });

  // ── Driver declines a ride ─────────────────────────────────────────────
  socket.on('decline_ride', async (data) => {
    try {
      const { rideId, driverId } = data;
      console.log(`❌ Driver ${driverId} declined ride ${rideId}`);

      // TODO: Send to next nearest driver
      // For now, notify rider of no drivers
      const ride = await Ride.findById(rideId);
      if (ride && ride.status === 'requested') {
        io.to(`rider_${ride.riderId}`).emit('no_drivers_available', { rideId });
        ride.status = 'cancelled';
        await ride.save();
      }
    } catch (err) {
      console.error('decline_ride error:', err);
    }
  });

  // ── Ride status updates (driver-side) ──────────────────────────────────
  socket.on('update_ride_status', async (data) => {
    try {
      const { rideId, status } = data;
      const ride = await Ride.findByIdAndUpdate(rideId, { status }, { new: true });

      if (ride) {
        io.to(`rider_${ride.riderId}`).emit('ride_status_updated', {
          rideId: ride._id,
          status: ride.status,
        });

        if (ride.driverId) {
          io.to(`driver_${ride.driverId}`).emit('ride_status_updated', {
            rideId: ride._id,
            status: ride.status,
          });
        }

        console.log(`📋 Ride ${rideId} status → ${status}`);

        // If completed, update driver stats
        if (status === 'completed' && ride.driverId) {
          await User.findOneAndUpdate(
            { authId: ride.driverId },
            { $inc: { totalTrips: 1 } }
          );
        }
      }
    } catch (err) {
      console.error('update_ride_status error:', err);
    }
  });

  // ── Cancel ride ────────────────────────────────────────────────────────
  socket.on('cancel_ride', async (data) => {
    try {
      const { rideId, cancelledBy } = data;
      const ride = await Ride.findByIdAndUpdate(rideId, { status: 'cancelled' }, { new: true });

      if (ride) {
        io.to(`rider_${ride.riderId}`).emit('ride_cancelled', { rideId, cancelledBy });
        if (ride.driverId) {
          io.to(`driver_${ride.driverId}`).emit('ride_cancelled', { rideId, cancelledBy });
        }
        console.log(`🚫 Ride ${rideId} cancelled by ${cancelledBy}`);
      }
    } catch (err) {
      console.error('cancel_ride error:', err);
    }
  });

  // ── Disconnect ─────────────────────────────────────────────────────────
  socket.on('disconnect', async () => {
    try {
      // Mark driver offline if they disconnect
      await User.findOneAndUpdate(
        { socketId: socket.id },
        { isOnline: false, socketId: null }
      );
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    } catch (err) {
      console.error('disconnect cleanup error:', err.message);
    }
  });
});

// ─── Health check ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: process.uptime(),
  });
});

// ─── Start Server ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 ChaloAkola Backend running on http://0.0.0.0:${PORT}`);
  console.log(`   REST API:  http://localhost:${PORT}/api`);
  console.log(`   Socket.IO: ws://localhost:${PORT}`);
});
