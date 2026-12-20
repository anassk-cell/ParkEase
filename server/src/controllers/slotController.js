import ParkingSlot from '../models/ParkingSlot.js';
import ParkingBlock from '../models/ParkingBlock.js';
import ParkingFacility from '../models/ParkingFacility.js';
import ParkingActivity from '../models/ParkingActivity.js';

export async function getSlots(req, res, next) {
  try {
    const { facilityId, blockId, status, slotType } = req.query;
    const query = {};
    if (facilityId) query.facilityId = facilityId;
    if (blockId) query.blockId = blockId;
    if (status && status !== 'all') query.status = status;
    if (slotType && slotType !== 'all') query.slotType = slotType;

    const slots = await ParkingSlot.find(query)
      .populate('blockId', 'name code level purpose')
      .populate('facilityId', 'name code hourlyRate')
      .sort({ rowLabel: 1, positionIndex: 1 })
      .lean();

    res.json({ success: true, data: slots });
  } catch (err) {
    next(err);
  }
}

export async function createSlot(req, res, next) {
  try {
    const { facilityId, blockId, slotCode, rowLabel, positionIndex, slotType, status, isCovered } = req.body;
    if (!facilityId || !blockId || !slotCode) {
      res.status(400);
      throw new Error('facilityId, blockId, and slotCode are required.');
    }

    const existingCount = await ParkingSlot.countDocuments({ blockId });
    const slot = await ParkingSlot.create({
      facilityId,
      blockId,
      slotCode: slotCode.trim().toUpperCase(),
      rowLabel: (rowLabel || 'R1').toUpperCase(),
      positionIndex: positionIndex || existingCount + 1,
      slotType: slotType || 'standard',
      status: status || 'available',
      isCovered: isCovered !== undefined ? isCovered : true,
    });

    await Promise.all([
      ParkingBlock.findByIdAndUpdate(blockId, { $inc: { capacity: 1 } }),
      ParkingFacility.findByIdAndUpdate(facilityId, { $inc: { totalSlots: 1 } }),
    ]);

    res.status(201).json({ success: true, data: slot });
  } catch (err) {
    next(err);
  }
}

export async function updateSlotStatus(req, res, next) {
  try {
    const { status, slotType, estimatedReleaseMinutes } = req.body;
    const validStatuses = ['available', 'occupied', 'reserved', 'unavailable'];
    if (status && !validStatuses.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status. Allowed: ${validStatuses.join(', ')}`);
    }

    const updates = {};
    if (status) {
      updates.status = status;
      updates.estimatedReleaseMinutes = status === 'occupied' ? estimatedReleaseMinutes ?? 24 : 0;
    }
    if (slotType) updates.slotType = slotType;

    const slot = await ParkingSlot.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate('facilityId', 'name code')
      .populate('blockId', 'name code');

    if (!slot) {
      res.status(404);
      throw new Error('Parking slot not found.');
    }

    await ParkingActivity.create({
      userId: req.user?._id || null,
      facilityId: slot.facilityId._id,
      slotId: slot._id,
      vehicleNumber: 'OPERATOR',
      actionType: 'status_updated',
      summary: `Slot ${slot.slotCode} (${slot.facilityId.name}) updated to ${slot.status.toUpperCase()}`,
      isSimulated: true,
    });

    res.json({ success: true, data: slot });
  } catch (err) {
    next(err);
  }
}

export async function logParkingMovement(req, res, next) {
  try {
    const { facilityId, slotId, vehicleNumber, actionType } = req.body;
    if (!facilityId || !slotId || !vehicleNumber || !['entry', 'exit'].includes(actionType)) {
      res.status(400);
      throw new Error('facilityId, slotId, vehicleNumber, and actionType (entry|exit) are required.');
    }

    const nextSlotStatus = actionType === 'entry' ? 'occupied' : 'available';
    const slot = await ParkingSlot.findByIdAndUpdate(
      slotId,
      {
        status: nextSlotStatus,
        estimatedReleaseMinutes: actionType === 'entry' ? 35 : 0,
      },
      { new: true }
    );

    if (!slot) {
      res.status(404);
      throw new Error('Slot not found.');
    }

    const activity = await ParkingActivity.create({
      userId: req.user._id,
      facilityId,
      slotId,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      actionType,
      summary: `${actionType === 'entry' ? 'Vehicle check-in' : 'Vehicle exit'} (${vehicleNumber.toUpperCase()}) at slot ${slot.slotCode}`,
      isSimulated: true,
    });

    res.status(201).json({ success: true, data: { slot, activity } });
  } catch (err) {
    next(err);
  }
}
