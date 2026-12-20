import mongoose from 'mongoose';

const parkingSlotSchema = new mongoose.Schema(
  {
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingFacility',
      required: true,
      index: true,
    },
    blockId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingBlock',
      required: true,
      index: true,
    },
    slotCode: { type: String, required: true, trim: true },
    rowLabel: { type: String, required: true, trim: true },
    positionIndex: { type: Number, required: true },
    slotType: {
      type: String,
      enum: ['standard', 'ev', 'accessible', 'compact', 'rental'],
      default: 'standard',
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'reserved', 'unavailable'],
      default: 'available',
    },
    isCovered: { type: Boolean, default: true },
    hourlyRateOverride: { type: Number, default: null },
    estimatedReleaseMinutes: { type: Number, default: 0 },
    sensorMode: {
      type: String,
      default: 'Simulated occupancy status',
    },
  },
  { timestamps: true, collection: 'ParkingSlots' }
);

parkingSlotSchema.index({ facilityId: 1, slotCode: 1 }, { unique: true });

export default mongoose.model('ParkingSlot', parkingSlotSchema);
