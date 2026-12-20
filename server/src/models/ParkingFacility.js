import mongoose from 'mongoose';

const parkingFacilitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    address: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    subRegion: {
      type: String,
      required: true,
      enum: [
        'Mumbai City',
        'Mumbai Suburban',
        'Thane',
        'Navi Mumbai',
        'Kalyan-Dombivli',
        'Bhiwandi',
        'Mira-Bhayandar',
        'Vasai-Virar',
        'Panvel',
        'Ulhasnagar',
        'Ambernath',
        'Badlapur',
      ],
    },
    city: { type: String, required: true, trim: true },
    zone: { type: String, required: true, trim: true },
    facilityType: {
      type: String,
      enum: ['Smart Garage', 'Metro & Rail Hub', 'Commercial Plaza', 'Terminal Lot'],
      default: 'Smart Garage',
    },
    hourlyRate: { type: Number, required: true, min: 0 },
    totalSlots: { type: Number, default: 0 },
    operatingHours: { type: String, default: '24/7 Automated Access' },
    amenities: [{ type: String }],
    status: {
      type: String,
      enum: ['active', 'maintenance', 'closed'],
      default: 'active',
    },
    operatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    mmrVerified: { type: Boolean, default: true },
    telemetrySource: {
      type: String,
      default: 'DEMO Simulated Telemetry (No live IoT hardware connected)',
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  { timestamps: true, collection: 'ParkingFacilities' }
);

export default mongoose.model('ParkingFacility', parkingFacilitySchema);
