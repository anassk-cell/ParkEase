import mongoose from 'mongoose';

const parkingActivitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingFacility', required: true },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', default: null },
    reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', default: null },
    vehicleNumber: { type: String, required: true, trim: true, uppercase: true },
    actionType: {
      type: String,
      enum: ['entry', 'exit', 'reservation_created', 'reservation_cancelled', 'status_updated', 'block_rebalanced'],
      required: true,
    },
    summary: { type: String, required: true },
    isSimulated: { type: Boolean, default: true },
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'ParkingActivity' }
);

export default mongoose.model('ParkingActivity', parkingActivitySchema);
