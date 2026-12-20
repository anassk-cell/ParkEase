import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/db.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import facilityRoutes from './routes/facilityRoutes.js';
import slotRoutes from './routes/slotRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import blockPlanningRoutes from './routes/blockPlanningRoutes.js';
import predictionRoutes from './routes/predictionRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import ParkingFacility from './models/ParkingFacility.js';
import ParkingSlot from './models/ParkingSlot.js';
import Reservation from './models/Reservation.js';
import User from './models/User.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  res.json({
    success: true,
    service: 'ParkEase API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/platform/stats', async (_req, res, next) => {
  try {
    const [facilities, totalSlots, availableSlots, reservations, users] = await Promise.all([
      ParkingFacility.countDocuments(),
      ParkingSlot.countDocuments(),
      ParkingSlot.countDocuments({ status: 'available' }),
      Reservation.countDocuments(),
      User.countDocuments(),
    ]);

    res.json({
      success: true,
      data: {
        facilities,
        totalSlots,
        availableSlots,
        reservations,
        users,
        recordedModelR2: 0.9998,
        telemetryMode: 'Simulated smart parking telemetry',
      },
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/facilities', facilityRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/block-planning', blockPlanningRoutes);
app.use('/api/predictions', predictionRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

async function bootstrap() {
  await connectDatabase();
  await seedDatabaseIfEmpty();
  app.listen(PORT, () => {
    console.log(`[ParkEase API] Listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[ParkEase API] Failed to start:', err);
  process.exit(1);
});
