import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingFacility', required: true },
    blockId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingBlock', default: null },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    inputs: {
      hourOfDay: { type: Number, required: true },
      dayOfWeek: { type: Number, required: true },
      occupancyPct: { type: Number, required: true },
      incomingRatePerHour: { type: Number, required: true },
      availableSlots: { type: Number, required: true },
    },
    predictedEtaMinutes: { type: Number, required: true },
    predictedAvailabilityLabel: { type: String, required: true },
    confidenceIntervalMinutes: { type: Number, default: 0.25 },
    modelEngine: { type: String, default: 'Linear Regression (Node Modular Bridge)' },
    modelSource: { type: String, enum: ['python-api', 'local-linear-regression'], default: 'local-linear-regression' },
    recordedEvalMetrics: {
      mae: { type: Number, default: 0.105 },
      r2: { type: Number, default: 0.9998 },
      note: {
        type: String,
        default: 'Previously recorded offline evaluation metrics; not guaranteed live performance.',
      },
    },
  },
  { timestamps: true, collection: 'Predictions' }
);

export default mongoose.model('Prediction', predictionSchema);
