import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ParkingFacility from '../models/ParkingFacility.js';
import ParkingBlock from '../models/ParkingBlock.js';
import ParkingSlot from '../models/ParkingSlot.js';
import Reservation from '../models/Reservation.js';
import ParkingActivity from '../models/ParkingActivity.js';
import Prediction from '../models/Prediction.js';
import { isPointInMmr } from '../utils/mmrGeo.js';

export async function seedDatabaseIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return { seeded: false };
  }

  console.log('[Seed] Populating ParkEase Mumbai Metropolitan Region (MMR) dataset...');
  const defaultPasswordHash = await bcrypt.hash('ParkEase@123', 10);

  const [adminUser, operatorUser, commuterUser, secondCommuter] = await User.create([
    {
      name: 'Rohan Deshmukh',
      email: 'admin@parkease.io',
      passwordHash: defaultPasswordHash,
      role: 'admin',
      vehicleNumber: 'MH-01-PE-0001',
      phone: '+91 22 4000 0101',
    },
    {
      name: 'Siddharth Kulkarni',
      email: 'operator@parkease.io',
      passwordHash: defaultPasswordHash,
      role: 'operator',
      vehicleNumber: 'MH-04-OP-0042',
      phone: '+91 22 4000 0142',
    },
    {
      name: 'Ananya Sharma',
      email: 'user@parkease.io',
      passwordHash: defaultPasswordHash,
      role: 'user',
      vehicleNumber: 'MH-02-EV-4821',
      phone: '+91 98200 11409',
    },
    {
      name: 'Kabir Mehta',
      email: 'kabir@mmrcommute.in',
      passwordHash: defaultPasswordHash,
      role: 'user',
      vehicleNumber: 'MH-43-NB-7742',
      phone: '+91 98200 22913',
    },
  ]);

  const facilitySpecs = [
    {
      name: 'BKC Financial Hub Smart Deck',
      code: 'MMR-BKC1',
      address: 'G Block, Bandra-Kurla Complex, Bandra East',
      locality: 'Bandra Kurla Complex (BKC)',
      subRegion: 'Mumbai Suburban',
      city: 'Mumbai',
      zone: 'Bandra East',
      facilityType: 'Commercial Plaza',
      hourlyRate: 80,
      operatingHours: '24/7 Automated FASTag & ANPR Access',
      amenities: ['EV Fast Charge', 'Covered Bays', 'Wheelchair Lift', 'Corporate Rental Pool'],
      coordinates: { lat: 19.0653, lng: 72.8685 },
      blocks: [
        { name: 'Block A — G-Block Executive Entry', code: 'A', level: 'Level P1', purpose: 'General Short-Term', count: 8, occ: 5, res: 1, unavail: 0 },
        { name: 'Block B — EV Charge Corridor', code: 'B', level: 'Level P1', purpose: 'EV & Eco', count: 8, occ: 4, res: 1, unavail: 0 },
        { name: 'Block C — Monthly Rental Zone', code: 'C', level: 'Level P2', purpose: 'Reserved & Rental', count: 8, occ: 2, res: 2, unavail: 1 },
      ],
    },
    {
      name: 'Dadar Central Metro-Rail Plaza',
      code: 'MMR-DDR2',
      address: 'Senapati Bapat Marg, Dadar West',
      locality: 'Dadar West',
      subRegion: 'Mumbai City',
      city: 'Mumbai',
      zone: 'Dadar',
      facilityType: 'Metro & Rail Hub',
      hourlyRate: 60,
      operatingHours: '05:00 – 01:00 Daily',
      amenities: ['Western & Central Rail Link', 'Covered Bays', 'Express Exit Lane'],
      coordinates: { lat: 19.0178, lng: 72.8432 },
      blocks: [
        { name: 'Block A — Rail Commuter Bay', code: 'A', level: 'Level 1', purpose: 'General Short-Term', count: 8, occ: 5, res: 1, unavail: 0 },
        { name: 'Block B — Compact & 4W Express', code: 'B', level: 'Level 2', purpose: 'Compact & Express', count: 8, occ: 3, res: 1, unavail: 0 },
      ],
    },
    {
      name: 'Andheri West Link Smart Garage',
      code: 'MMR-AND3',
      address: 'New Link Road, Near DN Nagar Metro, Andheri West',
      locality: 'Andheri West',
      subRegion: 'Mumbai Suburban',
      city: 'Mumbai',
      zone: 'Andheri',
      facilityType: 'Smart Garage',
      hourlyRate: 60,
      operatingHours: '24/7 Smart Access',
      amenities: ['Metro Line 2A Direct Access', 'EV Level 2', 'Covered Bays'],
      coordinates: { lat: 19.1197, lng: 72.8464 },
      blocks: [
        { name: 'Block A — Metro Interchange', code: 'A', level: 'Level 1', purpose: 'Accessible & Priority', count: 8, occ: 4, res: 1, unavail: 0 },
        { name: 'Block B — EV & Clean Mobility', code: 'B', level: 'Level 2', purpose: 'EV & Eco', count: 8, occ: 5, res: 1, unavail: 0 },
      ],
    },
    {
      name: 'Thane Ghodbunder Mobility Park',
      code: 'MMR-THN4',
      address: 'Ghodbunder Road, Majiwada Junction, Thane West',
      locality: 'Ghodbunder Road',
      subRegion: 'Thane',
      city: 'Thane',
      zone: 'Majiwada',
      facilityType: 'Smart Garage',
      hourlyRate: 50,
      operatingHours: '24/7 Automated Access',
      amenities: ['EV Charging', 'Covered Bays', 'Rental Passes', '24/7 Security'],
      coordinates: { lat: 19.2288, lng: 72.9718 },
      blocks: [
        { name: 'Block A — Eastern Express Arrival', code: 'A', level: 'Level 1', purpose: 'General Short-Term', count: 8, occ: 4, res: 1, unavail: 0 },
        { name: 'Block B — Thane Flex Rental', code: 'B', level: 'Level 2', purpose: 'Reserved & Rental', count: 8, occ: 2, res: 1, unavail: 1 },
      ],
    },
    {
      name: 'Vashi Sector 17 Infotech Deck',
      code: 'MMR-VSH5',
      address: 'Palm Beach Link, Sector 17, Vashi',
      locality: 'Vashi',
      subRegion: 'Navi Mumbai',
      city: 'Navi Mumbai',
      zone: 'Vashi',
      facilityType: 'Commercial Plaza',
      hourlyRate: 50,
      operatingHours: '24/7 Smart Access',
      amenities: ['EV Fast Charge', 'NMMC Transit Link', 'Covered Bays'],
      coordinates: { lat: 19.0771, lng: 72.9986 },
      blocks: [
        { name: 'Block A — Commercial Core', code: 'A', level: 'Level 1', purpose: 'General Short-Term', count: 8, occ: 3, res: 1, unavail: 0 },
        { name: 'Block B — EV Commuter Hub', code: 'B', level: 'Level 1', purpose: 'EV & Eco', count: 8, occ: 4, res: 1, unavail: 0 },
      ],
    },
    {
      name: 'Kalyan Junction Smart Terminal',
      code: 'MMR-KYN6',
      address: 'Station Road, Kalyan West',
      locality: 'Kalyan',
      subRegion: 'Kalyan-Dombivli',
      city: 'Kalyan-Dombivli',
      zone: 'Kalyan West',
      facilityType: 'Metro & Rail Hub',
      hourlyRate: 40,
      operatingHours: '05:00 – 00:30 Daily',
      amenities: ['Central Railway Link', 'Covered Bays', 'Monthly Pass Support'],
      coordinates: { lat: 19.235, lng: 73.1305 },
      blocks: [
        { name: 'Block A — Station Concourse', code: 'A', level: 'Ground', purpose: 'General Short-Term', count: 8, occ: 5, res: 1, unavail: 0 },
      ],
    },
    {
      name: 'Panvel Express Transit Lot',
      code: 'MMR-PNV7',
      address: 'Old Mumbai-Pune Hwy Link, Panvel',
      locality: 'Panvel',
      subRegion: 'Panvel',
      city: 'Panvel',
      zone: 'Panvel Terminal',
      facilityType: 'Terminal Lot',
      hourlyRate: 45,
      operatingHours: '24/7 Smart Access',
      amenities: ['Airport Corridor Ready', 'Long-Term Rental', '24/7 CCTV'],
      coordinates: { lat: 18.9894, lng: 73.1175 },
      blocks: [
        { name: 'Block A — Terminal Short-Stay', code: 'A', level: 'Ground', purpose: 'General Short-Term', count: 8, occ: 3, res: 1, unavail: 0 },
      ],
    },
    {
      name: 'Mira-Bhayandar Metro Park',
      code: 'MMR-MBH8',
      address: 'Mira-Bhayandar Road, Mira Road East',
      locality: 'Mira Road',
      subRegion: 'Mira-Bhayandar',
      city: 'Mira-Bhayandar',
      zone: 'Mira Road East',
      facilityType: 'Smart Garage',
      hourlyRate: 40,
      operatingHours: '24/7 Automated Access',
      amenities: ['Western Suburbs Link', 'EV Ready', 'Covered Bays'],
      coordinates: { lat: 19.2813, lng: 72.8655 },
      blocks: [
        { name: 'Block A — Western Express Bay', code: 'A', level: 'Level 1', purpose: 'General Short-Term', count: 8, occ: 4, res: 1, unavail: 0 },
      ],
    },
    {
      name: 'Vasai West Commuter Hub',
      code: 'MMR-VSI9',
      address: 'Ambadi Road, Vasai West',
      locality: 'Vasai',
      subRegion: 'Vasai-Virar',
      city: 'Vasai-Virar',
      zone: 'Vasai West',
      facilityType: 'Metro & Rail Hub',
      hourlyRate: 35,
      operatingHours: '05:30 – 00:00 Daily',
      amenities: ['Western Line Access', 'Compact Bays', '24/7 Security'],
      coordinates: { lat: 19.3812, lng: 72.8322 },
      blocks: [
        { name: 'Block A — Commuter Deck', code: 'A', level: 'Ground', purpose: 'Compact & Express', count: 8, occ: 3, res: 0, unavail: 0 },
      ],
    },
    {
      name: 'Bhiwandi Logistics & Civic Park',
      code: 'MMR-BWD10',
      address: 'Kalyan-Bhiwandi Road, Bhiwandi',
      locality: 'Bhiwandi',
      subRegion: 'Bhiwandi',
      city: 'Bhiwandi',
      zone: 'Bhiwandi Central',
      facilityType: 'Smart Garage',
      hourlyRate: 35,
      operatingHours: '24/7 Smart Access',
      amenities: ['Commercial Bay Access', 'Covered Bays', 'Rental Fleet Zone'],
      coordinates: { lat: 19.2967, lng: 73.0631 },
      blocks: [
        { name: 'Block A — Commercial Entry', code: 'A', level: 'Ground', purpose: 'Reserved & Rental', count: 8, occ: 4, res: 1, unavail: 0 },
      ],
    },
  ];

  const createdFacilities = [];
  const createdBlocks = [];
  const allSlotsPayload = [];

  for (const spec of facilitySpecs) {
    if (!isPointInMmr(spec.coordinates.lat, spec.coordinates.lng)) {
      throw new Error(`Seed facility ${spec.name} failed MMR boundary check!`);
    }
    const totalSlots = spec.blocks.reduce((sum, b) => sum + b.count, 0);
    const facility = await ParkingFacility.create({
      name: spec.name,
      code: spec.code,
      address: spec.address,
      locality: spec.locality,
      subRegion: spec.subRegion,
      city: spec.city,
      zone: spec.zone,
      facilityType: spec.facilityType,
      hourlyRate: spec.hourlyRate,
      totalSlots,
      operatingHours: spec.operatingHours,
      amenities: spec.amenities,
      status: 'active',
      operatorId: operatorUser._id,
      mmrVerified: true,
      coordinates: spec.coordinates,
    });
    createdFacilities.push(facility);

    for (const tpl of spec.blocks) {
      const block = await ParkingBlock.create({
        facilityId: facility._id,
        name: tpl.name,
        code: tpl.code,
        level: tpl.level,
        purpose: tpl.purpose,
        capacity: tpl.count,
        allocatedEvSlots: tpl.purpose === 'EV & Eco' ? 5 : 2,
        allocatedRentalSlots: tpl.purpose === 'Reserved & Rental' ? 4 : 1,
        targetUtilizationPct: 82,
      });
      createdBlocks.push(block);

      for (let i = 0; i < tpl.count; i++) {
        let status = 'available';
        if (i < tpl.occ) status = 'occupied';
        else if (i < tpl.occ + tpl.res) status = 'reserved';
        else if (i >= tpl.count - tpl.unavail) status = 'unavailable';

        let slotType = 'standard';
        if (tpl.purpose === 'EV & Eco' && i < 5) slotType = 'ev';
        else if (tpl.purpose === 'Reserved & Rental' && i < 4) slotType = 'rental';
        else if (tpl.purpose === 'Compact & Express' && i >= 4) slotType = 'compact';
        else if (i === 0) slotType = 'accessible';

        allSlotsPayload.push({
          facilityId: facility._id,
          blockId: block._id,
          slotCode: `${tpl.code}-${String(i + 1).padStart(2, '0')}`,
          rowLabel: i < 4 ? 'R1' : 'R2',
          positionIndex: (i % 4) + 1,
          slotType,
          status,
          isCovered: true,
          estimatedReleaseMinutes: status === 'occupied' ? 12 + ((i * 7) % 35) : status === 'reserved' ? 45 : 0,
        });
      }
    }
  }

  operatorUser.assignedFacilityIds = createdFacilities.map((f) => f._id);
  await operatorUser.save();

  const createdSlots = await ParkingSlot.insertMany(allSlotsPayload);

  const reservedSlotBkc = createdSlots.find(
    (s) => s.facilityId.equals(createdFacilities[0]._id) && s.status === 'reserved'
  );
  const reservedSlotThane = createdSlots.find(
    (s) => s.facilityId.equals(createdFacilities[3]._id) && s.status === 'reserved'
  );
  const availableSlotVashi = createdSlots.find(
    (s) => s.facilityId.equals(createdFacilities[4]._id) && s.status === 'available'
  );
  const rentalSlotBkc = createdSlots.find(
    (s) => s.facilityId.equals(createdFacilities[0]._id) && s.slotType === 'rental'
  );

  const now = Date.now();
  const reservations = await Reservation.create([
    {
      bookingReference: 'PK-MMR01',
      userId: commuterUser._id,
      facilityId: createdFacilities[0]._id,
      blockId: reservedSlotBkc.blockId,
      slotId: reservedSlotBkc._id,
      vehicleNumber: 'MH-02-EV-4821',
      startTime: new Date(now - 35 * 60 * 1000),
      endTime: new Date(now + 2.5 * 60 * 60 * 1000),
      durationHours: 3,
      totalAmount: 240,
      bookingType: 'hourly',
      status: 'active',
      notes: 'BKC G-Block EV charging session',
    },
    {
      bookingReference: 'PK-MMR02',
      userId: commuterUser._id,
      facilityId: createdFacilities[3]._id,
      blockId: reservedSlotThane.blockId,
      slotId: reservedSlotThane._id,
      vehicleNumber: 'MH-02-EV-4821',
      startTime: new Date(now + 3 * 60 * 60 * 1000),
      endTime: new Date(now + 6 * 60 * 60 * 1000),
      durationHours: 3,
      totalAmount: 150,
      bookingType: 'hourly',
      status: 'upcoming',
      notes: 'Evening Thane Ghodbunder stay',
    },
    {
      bookingReference: 'PK-MMR03',
      userId: commuterUser._id,
      facilityId: createdFacilities[4]._id,
      blockId: availableSlotVashi.blockId,
      slotId: availableSlotVashi._id,
      vehicleNumber: 'MH-02-EV-4821',
      startTime: new Date(now - 48 * 60 * 60 * 1000),
      endTime: new Date(now - 44 * 60 * 60 * 1000),
      durationHours: 4,
      totalAmount: 200,
      bookingType: 'hourly',
      status: 'completed',
      notes: 'Completed Vashi business visit',
    },
    {
      bookingReference: 'PK-MMR04',
      userId: secondCommuter._id,
      facilityId: createdFacilities[0]._id,
      blockId: rentalSlotBkc.blockId,
      slotId: rentalSlotBkc._id,
      vehicleNumber: 'MH-43-NB-7742',
      startTime: new Date(now - 2 * 60 * 60 * 1000),
      endTime: new Date(now + 6 * 60 * 60 * 1000),
      durationHours: 8,
      totalAmount: 640,
      bookingType: 'rental-pass',
      status: 'active',
      notes: 'Corporate flex rental pass',
    },
  ]);

  await ParkingActivity.create([
    {
      userId: commuterUser._id,
      facilityId: createdFacilities[0]._id,
      slotId: reservedSlotBkc._id,
      reservationId: reservations[0]._id,
      vehicleNumber: 'MH-02-EV-4821',
      actionType: 'entry',
      summary: `DEMO: Vehicle MH-02-EV-4821 checked into ${reservedSlotBkc.slotCode} at BKC Financial Hub Smart Deck`,
      isSimulated: true,
      occurredAt: new Date(now - 32 * 60 * 1000),
    },
    {
      userId: commuterUser._id,
      facilityId: createdFacilities[3]._id,
      slotId: reservedSlotThane._id,
      reservationId: reservations[1]._id,
      vehicleNumber: 'MH-02-EV-4821',
      actionType: 'reservation_created',
      summary: `Upcoming booking PK-MMR02 confirmed for ${reservedSlotThane.slotCode} at Thane Ghodbunder Mobility Park`,
      isSimulated: true,
      occurredAt: new Date(now - 90 * 60 * 1000),
    },
    {
      userId: operatorUser._id,
      facilityId: createdFacilities[1]._id,
      slotId: createdSlots[25]._id,
      vehicleNumber: 'MH-01-CD-3310',
      actionType: 'entry',
      summary: 'DEMO: Simulated gate entry (MH-01-CD-3310) at Dadar Central Metro-Rail Plaza',
      isSimulated: true,
      occurredAt: new Date(now - 16 * 60 * 1000),
    },
    {
      userId: operatorUser._id,
      facilityId: createdFacilities[4]._id,
      slotId: availableSlotVashi._id,
      vehicleNumber: 'MH-43-AA-9102',
      actionType: 'exit',
      summary: 'DEMO: Simulated exit (MH-43-AA-9102) released slot at Vashi Sector 17 Infotech Deck',
      isSimulated: true,
      occurredAt: new Date(now - 6 * 60 * 1000),
    },
  ]);

  await Prediction.create([
    {
      facilityId: createdFacilities[0]._id,
      blockId: createdBlocks[0]._id,
      requestedBy: operatorUser._id,
      inputs: { hourOfDay: 11, dayOfWeek: 3, occupancyPct: 74, incomingRatePerHour: 20, availableSlots: 8 },
      predictedEtaMinutes: 1.56,
      predictedAvailabilityLabel: 'Immediate Availability (< 2 min)',
      confidenceIntervalMinutes: 0.2,
      modelEngine: 'Linear Regression (Modular Node Service / Python-Ready Contract)',
      modelSource: 'local-linear-regression',
    },
    {
      facilityId: createdFacilities[1]._id,
      blockId: createdBlocks[3]._id,
      requestedBy: adminUser._id,
      inputs: { hourOfDay: 18, dayOfWeek: 5, occupancyPct: 88, incomingRatePerHour: 28, availableSlots: 2 },
      predictedEtaMinutes: 14.34,
      predictedAvailabilityLabel: 'High Congestion Wait (> 10 min)',
      confidenceIntervalMinutes: 0.35,
      modelEngine: 'Linear Regression (Modular Node Service / Python-Ready Contract)',
      modelSource: 'local-linear-regression',
    },
  ]);

  console.log('[Seed] MMR Seed Complete: 4 users, 10 MMR facilities, 15 blocks, 120 slots.');
  return { seeded: true };
}
