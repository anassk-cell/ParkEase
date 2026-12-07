import Booking from "../models/Booking.js";
import Facility from "../models/Facility.js";

export async function expireEndedBookings(now = new Date()) {
  const ended = await Booking.find({ status: "confirmed", endsAt: { $lte: now } })
    .select("_id facilityId slotNumber")
    .limit(250)
    .lean();
  let expiredCount = 0;
  for (const booking of ended) {
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: "confirmed", endsAt: { $lte: now } },
      { $set: { status: "expired" } },
      { new: true },
    );
    if (!updated) continue;
    await Facility.updateOne(
      { _id: booking.facilityId, "slots.number": booking.slotNumber, "slots.bookingId": booking._id },
      { $set: { "slots.$.status": "available", "slots.$.bookingId": null } },
    );
    expiredCount += 1;
  }
  return expiredCount;
}
