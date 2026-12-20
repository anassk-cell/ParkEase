import User from '../models/User.js';
import ParkingFacility from '../models/ParkingFacility.js';
import ParkingBlock from '../models/ParkingBlock.js';
import ParkingSlot from '../models/ParkingSlot.js';
import Reservation from '../models/Reservation.js';
import ParkingActivity from '../models/ParkingActivity.js';

export async function getAdminAnalytics(req, res, next) {
  try {
    const [
      totalUsers,
      totalFacilities,
      blocks,
      slots,
      reservations,
      facilities,
      recentActivities,
    ] = await Promise.all([
      User.countDocuments(),
      ParkingFacility.countDocuments(),
      ParkingBlock.find().populate('facilityId', 'name code subRegion').sort({ code: 1 }).lean(),
      ParkingSlot.find().lean(),
      Reservation.find().lean(),
      ParkingFacility.find().sort({ name: 1 }).lean(),
      ParkingActivity.find().populate('facilityId', 'name code subRegion').sort({ occurredAt: -1 }).limit(10).lean(),
    ]);

    const statusCounts = { available: 0, occupied: 0, reserved: 0, unavailable: 0 };
    for (const s of slots) {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
    }

    const totalSlots = slots.length;
    const currentOccupancyPct = totalSlots
      ? Math.round(((statusCounts.occupied + statusCounts.reserved) / totalSlots) * 100)
      : 0;

    const reservationStats = {
      total: reservations.length,
      active: reservations.filter((r) => r.status === 'active').length,
      upcoming: reservations.filter((r) => r.status === 'upcoming').length,
      completed: reservations.filter((r) => r.status === 'completed').length,
      cancelled: reservations.filter((r) => r.status === 'cancelled').length,
      totalRevenue: Number(
        reservations
          .filter((r) => r.status !== 'cancelled')
          .reduce((sum, r) => sum + (r.totalAmount || 0), 0)
          .toFixed(2)
      ),
    };

    const dailyOccupancy = [
      { hour: '06:00', occupiedPct: 24, availablePct: 76 },
      { hour: '09:00', occupiedPct: 72, availablePct: 28 },
      { hour: '12:00', occupiedPct: 84, availablePct: 16 },
      { hour: '15:00', occupiedPct: 79, availablePct: 21 },
      { hour: '18:00', occupiedPct: 91, availablePct: 9 },
      { hour: '21:00', occupiedPct: 52, availablePct: 48 },
    ];

    const weeklyBookings = [
      { day: 'Mon', bookings: 118, revenue: 14200 },
      { day: 'Tue', bookings: 132, revenue: 15840 },
      { day: 'Wed', bookings: 145, revenue: 17100 },
      { day: 'Thu', bookings: 151, revenue: 18350 },
      { day: 'Fri', bookings: 168, revenue: 20400 },
      { day: 'Sat', bookings: 142, revenue: 17600 },
      { day: 'Sun', bookings: 96, revenue: 11200 },
    ];

    const monthlyUtilization = facilities.map((facility) => {
      const fSlots = slots.filter((s) => s.facilityId.toString() === facility._id.toString());
      const fOccupied = fSlots.filter((s) => s.status === 'occupied' || s.status === 'reserved').length;
      const util = fSlots.length ? Math.round((fOccupied / fSlots.length) * 100) : 0;
      return {
        facility: facility.code,
        name: facility.name,
        subRegion: facility.subRegion,
        utilizationPct: util,
        available: fSlots.filter((s) => s.status === 'available').length,
        occupied: fOccupied,
      };
    });

    const slotDistribution = [
      { name: 'Available', value: statusCounts.available, color: '#159B68' },
      { name: 'Occupied', value: statusCounts.occupied, color: '#DC2626' },
      { name: 'Reserved', value: statusCounts.reserved, color: '#2475B9' },
      { name: 'Unavailable', value: statusCounts.unavailable, color: '#94A3B8' },
    ];

    res.json({
      success: true,
      data: {
        kpis: {
          totalUsers,
          totalFacilities,
          totalBlocks: blocks.length,
          totalSlots,
          currentOccupancyPct,
          statusCounts,
          reservationStats,
        },
        blocks,
        charts: {
          dailyOccupancy,
          weeklyBookings,
          monthlyUtilization,
          slotDistribution,
        },
        recentActivities,
        telemetryDisclaimer: 'DEMO: Charts combine live MongoDB slot state with simulated historical MMR telemetry.',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUsers(req, res, next) {
  try {
    const { role, search = '' } = req.query;
    const query = {};
    if (role && role !== 'all') query.role = role;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { email: regex }, { vehicleNumber: regex }];
    }

    const users = await User.find(query)
      .select('-passwordHash -resetToken')
      .populate('assignedFacilityIds', 'name code subRegion')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const { role, isActive, assignedFacilityIds } = req.body;
    const updates = {};
    if (role && ['user', 'operator', 'admin'].includes(role)) updates.role = role;
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (Array.isArray(assignedFacilityIds)) updates.assignedFacilityIds = assignedFacilityIds;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true })
      .select('-passwordHash -resetToken')
      .populate('assignedFacilityIds', 'name code subRegion');

    if (!user) {
      res.status(404);
      throw new Error('User not found.');
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}
