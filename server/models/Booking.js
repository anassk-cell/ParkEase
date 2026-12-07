import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
  slotNumber: { type: String, required: true },
  block: { type: String, required: true },
  status: { type: String, enum: ["confirmed", "cancelled", "expired"], default: "confirmed" },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
}, { timestamps: true });

bookingSchema.index({ facilityId: 1, slotNumber: 1, startsAt: 1, endsAt: 1 });

export default mongoose.model("Booking", bookingSchema);
