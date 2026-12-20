import Prediction from '../models/Prediction.js';
import ParkingFacility from '../models/ParkingFacility.js';
import ParkingSlot from '../models/ParkingSlot.js';
import { predictParkingEta, RECORDED_MODEL_METRICS } from '../services/etaPredictionService.js';

export async function runEtaPrediction(req, res, next) {
  try {
    const {
      facilityId,
      blockId = null,
      hourOfDay = new Date().getHours(),
      dayOfWeek = new Date().getDay(),
      occupancyPct,
      incomingRatePerHour = 18,
    } = req.body;

    if (!facilityId) {
      res.status(400);
      throw new Error('facilityId is required to generate an ETA prediction.');
    }

    const facility = await ParkingFacility.findById(facilityId).lean();
    if (!facility) {
      res.status(404);
      throw new Error('Parking facility not found.');
    }

    const slotQuery = { facilityId };
    if (blockId) slotQuery.blockId = blockId;
    const slots = await ParkingSlot.find(slotQuery).lean();
    const total = Math.max(1, slots.length);
    const availableSlots = slots.filter((s) => s.status === 'available').length;
    const derivedOcc = Math.round(((total - availableSlots) / total) * 100);
    const effectiveOcc = occupancyPct !== undefined && occupancyPct !== '' ? Number(occupancyPct) : derivedOcc;

    const result = await predictParkingEta({
      hourOfDay: Number(hourOfDay),
      dayOfWeek: Number(dayOfWeek),
      occupancyPct: effectiveOcc,
      incomingRatePerHour: Number(incomingRatePerHour),
      availableSlots,
    });

    const saved = await Prediction.create({
      facilityId,
      blockId: blockId || null,
      requestedBy: req.user?._id || null,
      inputs: {
        hourOfDay: Number(hourOfDay),
        dayOfWeek: Number(dayOfWeek),
        occupancyPct: effectiveOcc,
        incomingRatePerHour: Number(incomingRatePerHour),
        availableSlots,
      },
      predictedEtaMinutes: result.predictedEtaMinutes,
      predictedAvailabilityLabel: result.predictedAvailabilityLabel,
      confidenceIntervalMinutes: result.confidenceIntervalMinutes,
      modelEngine: result.modelEngine,
      modelSource: result.modelSource,
    });

    res.status(201).json({
      success: true,
      data: {
        prediction: saved,
        facilityName: facility.name,
        recordedModelMetrics: RECORDED_MODEL_METRICS,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPredictionHistory(req, res, next) {
  try {
    const { facilityId, limit = 20 } = req.query;
    const query = {};
    if (facilityId) query.facilityId = facilityId;

    const history = await Prediction.find(query)
      .populate('facilityId', 'name code')
      .populate('blockId', 'name code')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 20, 50))
      .lean();

    // Historical regression benchmark vs simulated observed series for charting
    const benchmarkSeries = [
      { interval: '08:00', predictedMin: 1.4, observedMin: 1.5, occupancyPct: 58 },
      { interval: '10:00', predictedMin: 3.1, observedMin: 3.0, occupancyPct: 76 },
      { interval: '12:00', predictedMin: 6.4, observedMin: 6.5, occupancyPct: 86 },
      { interval: '14:00', predictedMin: 5.8, observedMin: 5.7, occupancyPct: 84 },
      { interval: '16:00', predictedMin: 4.2, observedMin: 4.3, occupancyPct: 79 },
      { interval: '18:00', predictedMin: 7.9, observedMin: 7.8, occupancyPct: 91 },
      { interval: '20:00', predictedMin: 2.1, observedMin: 2.2, occupancyPct: 64 },
      { interval: '22:00', predictedMin: 0.9, observedMin: 0.9, occupancyPct: 42 },
    ];

    res.json({
      success: true,
      data: {
        history,
        benchmarkSeries,
        recordedModelMetrics: RECORDED_MODEL_METRICS,
      },
    });
  } catch (err) {
    next(err);
  }
}
