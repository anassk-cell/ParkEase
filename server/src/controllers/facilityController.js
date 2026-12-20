import ParkingFacility from '../models/ParkingFacility.js';
import ParkingBlock from '../models/ParkingBlock.js';
import ParkingSlot from '../models/ParkingSlot.js';
import ParkingActivity from '../models/ParkingActivity.js';
import {
  getMmrGeoJson,
  isOutOfRegionSearch,
  isPointInMmr,
  MMR_BBOX,
  MMR_SUBREGIONS,
} from '../utils/mmrGeo.js';

export async function getMmrBoundary(_req, res) {
  res.json({
    success: true,
    data: {
      regionName: 'Mumbai Metropolitan Region (MMR)',
      authority: 'MMRDA Geospatial Boundary (OpenStreetMap Relation 13312356)',
      bbox: MMR_BBOX,
      subRegions: MMR_SUBREGIONS,
      geojson: getMmrGeoJson(),
    },
  });
}

export async function getFacilities(req, res, next) {
  try {
    const { search = '', subRegion = '', status = '', availability = '' } = req.query;

    const outOfRegionCity = isOutOfRegionSearch(search);
    if (outOfRegionCity) {
      return res.json({
        success: true,
        data: [],
        outOfRegion: true,
        searchedTerm: search,
        message: `ParkEase operates exclusively within the Mumbai Metropolitan Region (MMR). "${search.trim()}" is outside the supported MMR service boundary.`,
        telemetryNote: 'DEMO Simulated Facility Telemetry',
      });
    }

    const query = {};
    if (subRegion && subRegion !== 'all') query.subRegion = subRegion;
    if (status && status !== 'all') query.status = status;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { locality: regex },
        { subRegion: regex },
        { address: regex },
        { city: regex },
        { zone: regex },
        { code: regex },
      ];
    }

    const rawFacilities = await ParkingFacility.find(query).sort({ name: 1 }).lean();

    // Strict MMR boundary enforcement: never surface facilities outside MMR polygon
    const facilities = rawFacilities.filter((f) =>
      isPointInMmr(f.coordinates?.lat, f.coordinates?.lng)
    );
    const facilityIds = facilities.map((f) => f._id);

    const slotStats = await ParkingSlot.aggregate([
      { $match: { facilityId: { $in: facilityIds } } },
      {
        $group: {
          _id: { facilityId: '$facilityId', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]);

    const statsMap = {};
    for (const row of slotStats) {
      const fid = row._id.facilityId.toString();
      if (!statsMap[fid]) {
        statsMap[fid] = { available: 0, occupied: 0, reserved: 0, unavailable: 0, total: 0 };
      }
      statsMap[fid][row._id.status] = row.count;
      statsMap[fid].total += row.count;
    }

    let enriched = facilities.map((facility) => {
      const counts = statsMap[facility._id.toString()] || {
        available: 0,
        occupied: 0,
        reserved: 0,
        unavailable: 0,
        total: facility.totalSlots || 0,
      };
      const occupancyRate =
        counts.total > 0 ? Math.round(((counts.occupied + counts.reserved) / counts.total) * 100) : 0;
      const estimatedWaitMinutes =
        counts.available >= 4 ? 0 : counts.available > 0 ? 2 : Math.max(4, Math.round((occupancyRate - 75) * 0.45));

      return {
        ...facility,
        mmrVerified: true,
        slotSummary: counts,
        occupancyRate,
        estimatedWaitMinutes,
      };
    });

    if (availability === 'available') {
      enriched = enriched.filter((f) => (f.slotSummary?.available || 0) > 0);
    }

    res.json({
      success: true,
      data: enriched,
      outOfRegion: false,
      telemetryNote: 'DEMO Simulated Facility Telemetry (No live IoT hardware connected)',
    });
  } catch (err) {
    next(err);
  }
}

export async function getFacilityById(req, res, next) {
  try {
    const facility = await ParkingFacility.findById(req.params.id).lean();
    if (!facility) {
      res.status(404);
      throw new Error('Parking facility not found.');
    }

    if (!isPointInMmr(facility.coordinates?.lat, facility.coordinates?.lng)) {
      res.status(403);
      throw new Error('Facility coordinates fall outside the authorized Mumbai Metropolitan Region (MMR) boundary.');
    }

    const [blocks, slots] = await Promise.all([
      ParkingBlock.find({ facilityId: facility._id }).sort({ code: 1 }).lean(),
      ParkingSlot.find({ facilityId: facility._id }).sort({ rowLabel: 1, positionIndex: 1 }).lean(),
    ]);

    res.json({
      success: true,
      data: {
        facility,
        blocks,
        slots,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createFacility(req, res, next) {
  try {
    const {
      name,
      code,
      address,
      locality,
      subRegion,
      city,
      zone,
      facilityType,
      hourlyRate,
      operatingHours,
      amenities,
      coordinates,
    } = req.body;

    if (!name || !code || !address || !subRegion || hourlyRate === undefined || !coordinates) {
      res.status(400);
      throw new Error('Name, code, address, MMR sub-region, hourlyRate, and coordinates (lat, lng) are required.');
    }

    const lat = Number(coordinates.lat);
    const lng = Number(coordinates.lng);
    if (!isPointInMmr(lat, lng)) {
      res.status(400);
      throw new Error(
        `Coordinates (${lat}, ${lng}) are outside the Mumbai Metropolitan Region (MMR) boundary. ParkEase only supports MMR facilities.`
      );
    }

    const facility = await ParkingFacility.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      address: address.trim(),
      locality: (locality || zone || subRegion).trim(),
      subRegion,
      city: (city || subRegion).trim(),
      zone: (zone || locality || subRegion).trim(),
      facilityType: facilityType || 'Smart Garage',
      hourlyRate: Number(hourlyRate),
      operatingHours: operatingHours || '24/7 Automated Access',
      amenities: Array.isArray(amenities) ? amenities : ['FASTag / ANPR Gate', 'EV Ready', '24/7 CCTV'],
      operatorId: req.user._id,
      mmrVerified: true,
      coordinates: { lat, lng },
      totalSlots: 12,
    });

    const block = await ParkingBlock.create({
      facilityId: facility._id,
      name: 'Block A — Main Entry',
      code: 'A',
      level: 'Level 1',
      purpose: 'General Short-Term',
      capacity: 12,
      allocatedEvSlots: 2,
      allocatedRentalSlots: 2,
    });

    const slotsPayload = Array.from({ length: 12 }, (_, idx) => ({
      facilityId: facility._id,
      blockId: block._id,
      slotCode: `A-${String(idx + 1).padStart(2, '0')}`,
      rowLabel: idx < 6 ? 'R1' : 'R2',
      positionIndex: (idx % 6) + 1,
      slotType: idx < 2 ? 'ev' : idx === 11 ? 'accessible' : 'standard',
      status: idx % 4 === 1 ? 'occupied' : 'available',
      isCovered: true,
    }));
    await ParkingSlot.insertMany(slotsPayload);

    await ParkingActivity.create({
      userId: req.user._id,
      facilityId: facility._id,
      vehicleNumber: 'SYSTEM',
      actionType: 'status_updated',
      summary: `Created MMR facility ${facility.name} (${facility.code}) in ${facility.subRegion} with 12 initial bays`,
      isSimulated: true,
    });

    res.status(201).json({ success: true, data: facility });
  } catch (err) {
    next(err);
  }
}

export async function updateFacility(req, res, next) {
  try {
    const updates = {};
    const allowed = [
      'name',
      'address',
      'locality',
      'subRegion',
      'city',
      'zone',
      'facilityType',
      'hourlyRate',
      'status',
      'operatingHours',
      'amenities',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (req.body.coordinates) {
      const lat = Number(req.body.coordinates.lat);
      const lng = Number(req.body.coordinates.lng);
      if (!isPointInMmr(lat, lng)) {
        res.status(400);
        throw new Error('Updated coordinates fall outside the Mumbai Metropolitan Region (MMR) boundary.');
      }
      updates.coordinates = { lat, lng };
    }

    const facility = await ParkingFacility.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!facility) {
      res.status(404);
      throw new Error('Parking facility not found.');
    }

    res.json({ success: true, data: facility });
  } catch (err) {
    next(err);
  }
}

export async function deleteFacility(req, res, next) {
  try {
    const facility = await ParkingFacility.findById(req.params.id);
    if (!facility) {
      res.status(404);
      throw new Error('Parking facility not found.');
    }

    await Promise.all([
      ParkingSlot.deleteMany({ facilityId: facility._id }),
      ParkingBlock.deleteMany({ facilityId: facility._id }),
      ParkingFacility.deleteOne({ _id: facility._id }),
    ]);

    res.json({ success: true, message: `Facility "${facility.name}" removed.` });
  } catch (err) {
    next(err);
  }
}
