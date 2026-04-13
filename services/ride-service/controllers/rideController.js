import Ride from '../models/Ride.js';

const vehicleRates = {
  bike: 8,
  auto: 12,
  mini: 15,
  sedan: 22
};

const getFareEstimates = async (req, res) => {
  try {
    const { pickup, drop } = req.body;
    let distanceKm = 5;
    let durationMins = 15;

    if (pickup && drop && pickup.lat && pickup.lng && drop.lat && drop.lng) {
      try {
        const url = `http://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=false`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.routes && data.routes.length > 0) {
          distanceKm = data.routes[0].distance / 1000;
          durationMins = data.routes[0].duration / 60;
        }
      } catch (err) {
        console.error('OSRM API failed, falling back to mock distance', err);
      }
    } else {
       distanceKm = Math.floor(Math.random() * 15) + 2;
       durationMins = distanceKm * 3;
    }
    
    distanceKm = Math.max(1, Math.round(distanceKm * 10) / 10);
    durationMins = Math.max(5, Math.round(durationMins));

    const estimates = Object.keys(vehicleRates).map(type => ({
      type,
      fare: Math.round(distanceKm * vehicleRates[type]),
      distance: `${distanceKm} km`,
      duration: `${durationMins} mins`
    }));

    res.json({ status: 'success', data: estimates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const bookRide = async (req, res) => {
  try {
    const { userId, pickup, drop, vehicleType, fare, distance, duration } = req.body;
    
    const ride = new Ride({
      userId,
      pickup,
      drop,
      vehicleType: vehicleType || 'mini',
      status: 'searching',
      fare,
      distance,
      duration
    });

    await ride.save();
    res.status(201).json(ride);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateRideStatus = async (req, res) => {
  try {
    const { rideId, driverId, status } = req.body;
    const update = { status };
    if (driverId) update.driverId = driverId;

    const ride = await Ride.findByIdAndUpdate(rideId, update, { new: true });
    if (!ride) return res.status(404).json({ error: 'Ride not found' });
    res.json(ride);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getRideHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const rides = await Ride.find({ userId }).sort({ createdAt: -1 });
    res.json(rides);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getActiveRide = async (req, res) => {
  try {
    const { userId } = req.params;
    const ride = await Ride.findOne({ userId, status: { $in: ['searching', 'accepted', 'ongoing'] } }).sort({ createdAt: -1 });
    res.json(ride);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Driver: get all pending rides (searching status)
const getPendingRides = async (req, res) => {
  try {
    const { vehicleType } = req.query;
    const query = { status: 'searching' };
    if (vehicleType) query.vehicleType = vehicleType;

    const rides = await Ride.find(query).sort({ createdAt: -1 }).limit(20);
    res.json(rides);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Driver: accept a ride
const acceptRide = async (req, res) => {
  try {
    const { driverId } = req.body;
    const ride = await Ride.findByIdAndUpdate(req.params.rideId, { status: 'accepted', driverId }, { new: true });
    if (!ride) return res.status(404).json({ error: 'Ride not found' });
    res.json(ride);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Driver: reject a ride
const rejectRide = async (req, res) => {
  try {
    const ride = await Ride.findByIdAndUpdate(req.params.rideId, { status: 'searching' }, { new: true });
    res.json(ride);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export default { getFareEstimates, bookRide, updateRideStatus, getRideHistory, getActiveRide, getPendingRides, acceptRide, rejectRide };
