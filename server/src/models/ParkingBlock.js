import mongoose from 'mongoose';

const parkingBlockSchema = new mongoose.Schema(
  {
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingFacility',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    level: { type: String, required: true, trim: true },
    purpose: {
      type: String,
      enum: ['General Short-Term', 'EV & Eco', 'Reserved & Rental', 'Compact & Express', 'Accessible & Priority'],
      default: 'General Short-Term',
    },
    capacity: { type: Number, required: true, min: 1 },
    allocatedRentalSlots: { type: Number, default: 0 },
    allocatedEvSlots: { type: Number, default: 0 },
    targetUtilizationPct: { type: Number, default: 82 },
    autoPlanEnabled: { type: Boolean, default: true },
    lastRebalancedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'ParkingBlocks' }
);

export default mongoose.model('ParkingBlock', parkingBlockSchema);
