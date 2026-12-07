import mongoose from "mongoose";

const slotSchema = new mongoose.Schema({
  number: { type: String, required: true, trim: true },
  block: { type: String, required: true, trim: true },
  status: { type: String, enum: ["available", "occupied", "reserved"], default: "available" },
  bookingId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { _id: false });

const facilitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  area: { type: String, required: true, trim: true, maxlength: 80 },
  address: { type: String, required: true, trim: true, maxlength: 200 },
  location: {
    type: { type: String, enum: ["Point"], required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (coordinates) => coordinates.length === 2
          && Number.isFinite(coordinates[0])
          && Number.isFinite(coordinates[1]),
        message: "Coordinates must be [longitude, latitude].",
      },
    },
  },
  operatorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  slots: { type: [slotSchema], default: [] },
}, { timestamps: true });

facilitySchema.index({ location: "2dsphere" });
facilitySchema.index({ area: 1, status: 1 });
facilitySchema.index({ name: "text", area: "text", address: "text" });

export default mongoose.model("Facility", facilitySchema);
