import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema(
  {
    bookingReference: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingFacility', required: true },
    blockId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingBlock', required: true },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', required: true },
    vehicleNumber: { type: String, required: true, trim: true, uppercase: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    durationHours: { type: Number, required: true, min: 1 },
    totalAmount: { type: Number, required: true, min: 0 },
    bookingType: {
      type: String,
      enum: ['hourly', 'rental-pass'],
      default: 'hourly',
    },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed', 'cancelled'],
      default: 'active',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'Reservations' }
);

export default mongoose.model('Reservation', reservationSchema);
