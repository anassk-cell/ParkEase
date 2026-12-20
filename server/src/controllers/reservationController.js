import Reservation from '../models/Reservation.js';
import ParkingSlot from '../models/ParkingSlot.js';
import ParkingFacility from '../models/ParkingFacility.js';
import ParkingActivity from '../models/ParkingActivity.js';

function makeReference() {
  return `PK-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
}

export async function getReservations(req, res, next) {
  try {
    const { scope, status, facilityId } = req.query;
    const query = {};

    if (req.user.role === 'user' || scope !== 'all') {
      query.userId = req.user._id;
    }
    if (status && status !== 'all') query.status = status;
    if (facilityId) query.facilityId = facilityId;

    const reservations = await Reservation.find(query)
      .populate('userId', 'name email vehicleNumber')
      .populate('facilityId', 'name code address locality subRegion city hourlyRate')
      .populate('blockId', 'name code level')
      .populate('slotId', 'slotCode slotType status')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: reservations });
  } catch (err) {
    next(err);
  }
}

export async function createReservation(req, res, next) {
  try {
    const { facilityId, slotId, vehicleNumber, startTime, durationHours, bookingType, notes } = req.body;

    if (!facilityId || !slotId || !vehicleNumber || !durationHours) {
      res.status(400);
      throw new Error('Facility, slot, vehicle number, and duration are required.');
    }

    const hours = Number(durationHours);
    if (Number.isNaN(hours) || hours < 1 || hours > 720) {
      res.status(400);
      throw new Error('Duration must be between 1 and 720 hours.');
    }

    const [facility, slot] = await Promise.all([
      ParkingFacility.findById(facilityId),
      ParkingSlot.findById(slotId),
    ]);

    if (!facility || !slot) {
      res.status(404);
      throw new Error('Selected facility or parking slot was not found.');
    }

    if (slot.status === 'occupied' || slot.status === 'unavailable') {
      res.status(409);
      throw new Error(`Slot ${slot.slotCode} is currently ${slot.status} and cannot be reserved.`);
    }

    const start = startTime ? new Date(startTime) : new Date();
    if (Number.isNaN(start.getTime())) {
      res.status(400);
      throw new Error('Invalid start time provided.');
    }
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);

    // Prevent conflicting overlapping reservations on the same slot & time window
    const conflict = await Reservation.findOne({
      slotId: slot._id,
      status: { $in: ['active', 'upcoming'] },
      startTime: { $lt: end },
      endTime: { $gt: start },
    });

    if (conflict) {
      res.status(409);
      throw new Error(
        `Slot ${slot.slotCode} already has an overlapping ${conflict.status} reservation (${conflict.bookingReference}) during that time window.`
      );
    }

    if (slot.status === 'reserved' && start.getTime() - Date.now() <= 15 * 60 * 1000) {
      res.status(409);
      throw new Error(`Slot ${slot.slotCode} is currently reserved for immediate arrival.`);
    }

    const rate = slot.hourlyRateOverride ?? facility.hourlyRate;
    const totalAmount = Number((rate * hours).toFixed(2));
    const isFuture = start.getTime() - Date.now() > 15 * 60 * 1000;

    const reservation = await Reservation.create({
      bookingReference: makeReference(),
      userId: req.user._id,
      facilityId: facility._id,
      blockId: slot.blockId,
      slotId: slot._id,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      startTime: start,
      endTime: end,
      durationHours: hours,
      totalAmount,
      bookingType: bookingType === 'rental-pass' ? 'rental-pass' : 'hourly',
      status: isFuture ? 'upcoming' : 'active',
      notes: notes || '',
    });

    if (!isFuture || slot.status === 'available') {
      slot.status = 'reserved';
      slot.estimatedReleaseMinutes = Math.min(hours * 60, 120);
      await slot.save();
    }

    await ParkingActivity.create({
      userId: req.user._id,
      facilityId: facility._id,
      slotId: slot._id,
      reservationId: reservation._id,
      vehicleNumber: reservation.vehicleNumber,
      actionType: 'reservation_created',
      summary: `Reserved ${slot.slotCode} at ${facility.name} (${reservation.bookingReference}) for ${hours}h`,
      isSimulated: true,
    });

    const populated = await Reservation.findById(reservation._id)
      .populate('facilityId', 'name code address locality subRegion city hourlyRate')
      .populate('blockId', 'name code level')
      .populate('slotId', 'slotCode slotType status');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function cancelReservation(req, res, next) {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      res.status(404);
      throw new Error('Reservation not found.');
    }

    const isOwner = reservation.userId.toString() === req.user._id.toString();
    const isStaff = ['operator', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      res.status(403);
      throw new Error('You are not authorized to cancel this reservation.');
    }

    if (!['active', 'upcoming'].includes(reservation.status)) {
      res.status(400);
      throw new Error(`Reservation is already ${reservation.status} and cannot be cancelled.`);
    }

    reservation.status = 'cancelled';
    await reservation.save();

    const remainingActive = await Reservation.countDocuments({
      slotId: reservation.slotId,
      status: { $in: ['active', 'upcoming'] },
    });

    if (remainingActive === 0) {
      await ParkingSlot.findByIdAndUpdate(reservation.slotId, {
        status: 'available',
        estimatedReleaseMinutes: 0,
      });
    }

    await ParkingActivity.create({
      userId: req.user._id,
      facilityId: reservation.facilityId,
      slotId: reservation.slotId,
      reservationId: reservation._id,
      vehicleNumber: reservation.vehicleNumber,
      actionType: 'reservation_cancelled',
      summary: `Cancelled reservation ${reservation.bookingReference}; slot released back to available pool`,
      isSimulated: true,
    });

    res.json({ success: true, data: reservation });
  } catch (err) {
    next(err);
  }
}

export async function updateReservationStatus(req, res, next) {
  try {
    const { status } = req.body;
    const valid = ['upcoming', 'active', 'completed', 'cancelled'];
    if (!valid.includes(status)) {
      res.status(400);
      throw new Error('Invalid reservation status.');
    }

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      res.status(404);
      throw new Error('Reservation not found.');
    }

    reservation.status = status;
    await reservation.save();

    if (status === 'completed' || status === 'cancelled') {
      await ParkingSlot.findByIdAndUpdate(reservation.slotId, { status: 'available', estimatedReleaseMinutes: 0 });
    } else if (status === 'active') {
      await ParkingSlot.findByIdAndUpdate(reservation.slotId, { status: 'reserved' });
    }

    res.json({ success: true, data: reservation });
  } catch (err) {
    next(err);
  }
}

export async function getRecentActivity(req, res, next) {
  try {
    const { facilityId, limit = 15, scope } = req.query;
    const query = {};
    if (facilityId) query.facilityId = facilityId;
    if (req.user.role === 'user' && scope !== 'all') {
      query.$or = [{ userId: req.user._id }, { userId: null }];
    }

    const activities = await ParkingActivity.find(query)
      .populate('facilityId', 'name code subRegion')
      .populate('slotId', 'slotCode')
      .sort({ occurredAt: -1 })
      .limit(Math.min(Number(limit) || 15, 50))
      .lean();

    res.json({ success: true, data: activities });
  } catch (err) {
    next(err);
  }
}
