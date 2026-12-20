import ParkingBlock from '../models/ParkingBlock.js';
import ParkingSlot from '../models/ParkingSlot.js';
import ParkingFacility from '../models/ParkingFacility.js';
import ParkingActivity from '../models/ParkingActivity.js';

export async function getBlockPlanningOverview(req, res, next) {
  try {
    const { facilityId } = req.query;
    const facilities = await ParkingFacility.find().sort({ name: 1 }).lean();
    const targetFacilityId = facilityId || facilities[0]?._id;

    if (!targetFacilityId) {
      return res.json({ success: true, data: { facilities: [], blocks: [], suggestions: [], summary: {} } });
    }

    const [blocks, slots] = await Promise.all([
      ParkingBlock.find({ facilityId: targetFacilityId }).sort({ code: 1 }).lean(),
      ParkingSlot.find({ facilityId: targetFacilityId }).sort({ rowLabel: 1, positionIndex: 1 }).lean(),
    ]);

    const enrichedBlocks = blocks.map((block) => {
      const blockSlots = slots.filter((s) => s.blockId.toString() === block._id.toString());
      const counts = { available: 0, occupied: 0, reserved: 0, unavailable: 0 };
      const byType = { standard: 0, ev: 0, accessible: 0, compact: 0, rental: 0 };

      for (const s of blockSlots) {
        counts[s.status] = (counts[s.status] || 0) + 1;
        byType[s.slotType] = (byType[s.slotType] || 0) + 1;
      }

      const activePool = Math.max(1, blockSlots.length - counts.unavailable);
      const occupancyPct = Math.round(((counts.occupied + counts.reserved) / activePool) * 100);
      const utilizationEfficiency = Math.min(100, Math.round(occupancyPct * 0.92 + (counts.reserved > 0 ? 6 : 0)));
      const estimatedWaitMinutes =
        counts.available >= 3 ? 0 : counts.available > 0 ? 1.5 : Math.max(3, Math.round((occupancyPct - 75) * 0.4));

      return {
        ...block,
        slotCount: blockSlots.length,
        slots: blockSlots,
        counts,
        byType,
        occupancyPct,
        utilizationEfficiency,
        estimatedWaitMinutes,
      };
    });

    // Transparent demonstration heuristic for automated block rebalancing
    const sortedByOcc = [...enrichedBlocks].sort((a, b) => b.occupancyPct - a.occupancyPct);
    const highest = sortedByOcc[0];
    const lowest = sortedByOcc[sortedByOcc.length - 1];

    const suggestions = [];
    if (highest && lowest && highest._id.toString() !== lowest._id.toString()) {
      const spread = highest.occupancyPct - lowest.occupancyPct;
      if (spread >= 8) {
        suggestions.push({
          id: 'rebalance-overflow',
          title: `Route Overflow Traffic from Block ${highest.code} to Block ${lowest.code}`,
          description: `Block ${highest.code} sits at ${highest.occupancyPct}% saturation while Block ${lowest.code} is at ${lowest.occupancyPct}%. Raising overflow routing target balances gate wait times across levels.`,
          sourceBlockId: highest._id,
          targetBlockId: lowest._id,
          projectedUtilizationGainPct: Math.min(14, Math.max(4, Math.round(spread * 0.35))),
          actionType: 'rebalance_blocks',
        });
      }
    }

    const lowEvBlock = enrichedBlocks.find((b) => b.byType.ev < 3 && b.counts.available >= 2);
    if (lowEvBlock) {
      suggestions.push({
        id: 'ev-conversion',
        title: `Convert 2 Standard Bays to EV-Ready in Block ${lowEvBlock.code}`,
        description: `MMR commuter EV demand shows unused fast-turn capacity in ${lowEvBlock.name}. Re-designating 2 open bays captures higher-yield EV reservations.`,
        targetBlockId: lowEvBlock._id,
        projectedUtilizationGainPct: 6,
        actionType: 'allocate_ev',
      });
    }

    const rentalCandidate = enrichedBlocks.find((b) => b.byType.rental < 3 && b.counts.available >= 2);
    if (rentalCandidate) {
      suggestions.push({
        id: 'rental-pool',
        title: `Reserve Flex Rental Pool in Block ${rentalCandidate.code}`,
        description: `Designate 2 available bays in ${rentalCandidate.name} for corporate monthly/daily rental passes to stabilize baseline weekday occupancy.`,
        targetBlockId: rentalCandidate._id,
        projectedUtilizationGainPct: 5,
        actionType: 'allocate_rental',
      });
    }

    const totalSlots = enrichedBlocks.reduce((sum, b) => sum + b.slotCount, 0);
    const totalAvailable = enrichedBlocks.reduce((sum, b) => sum + b.counts.available, 0);
    const avgOccupancy = enrichedBlocks.length
      ? Math.round(enrichedBlocks.reduce((sum, b) => sum + b.occupancyPct, 0) / enrichedBlocks.length)
      : 0;

    res.json({
      success: true,
      data: {
        facilities,
        selectedFacilityId: targetFacilityId,
        blocks: enrichedBlocks,
        suggestions,
        algorithmNote:
          'Transparent demonstration planning heuristic computed from live MongoDB block occupancy spread (labeled demonstration engine).',
        summary: {
          totalBlocks: enrichedBlocks.length,
          totalSlots,
          totalAvailable,
          avgOccupancyPct: avgOccupancy,
          estimatedOverallWaitMinutes: totalAvailable >= 6 ? 0 : totalAvailable > 0 ? 1.8 : 6.5,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function applyBlockPlan(req, res, next) {
  try {
    const { facilityId, targetBlockId, actionType } = req.body;
    if (!facilityId || !targetBlockId || !actionType) {
      res.status(400);
      throw new Error('facilityId, targetBlockId, and actionType are required.');
    }

    const block = await ParkingBlock.findById(targetBlockId);
    if (!block) {
      res.status(404);
      throw new Error('Target parking block not found.');
    }

    let message = '';
    if (actionType === 'allocate_ev') {
      const candidateSlots = await ParkingSlot.find({
        blockId: block._id,
        status: 'available',
        slotType: 'standard',
      }).limit(2);
      for (const slot of candidateSlots) {
        slot.slotType = 'ev';
        await slot.save();
      }
      block.allocatedEvSlots += candidateSlots.length;
      block.lastRebalancedAt = new Date();
      await block.save();
      message = `Converted ${candidateSlots.length} available bays in Block ${block.code} to EV-ready slots.`;
    } else if (actionType === 'allocate_rental') {
      const candidateSlots = await ParkingSlot.find({
        blockId: block._id,
        status: 'available',
        slotType: { $in: ['standard', 'compact'] },
      }).limit(2);
      for (const slot of candidateSlots) {
        slot.slotType = 'rental';
        await slot.save();
      }
      block.allocatedRentalSlots += candidateSlots.length;
      block.lastRebalancedAt = new Date();
      await block.save();
      message = `Allocated ${candidateSlots.length} bays in Block ${block.code} to the Flex Rental Pool.`;
    } else {
      block.targetUtilizationPct = Math.min(92, block.targetUtilizationPct + 4);
      block.lastRebalancedAt = new Date();
      await block.save();
      message = `Updated overflow routing & target utilization (${block.targetUtilizationPct}%) for Block ${block.code}.`;
    }

    await ParkingActivity.create({
      userId: req.user._id,
      facilityId,
      vehicleNumber: 'AUTOPLAN',
      actionType: 'block_rebalanced',
      summary: message,
      isSimulated: true,
    });

    res.json({ success: true, message, data: block });
  } catch (err) {
    next(err);
  }
}

export async function createBlock(req, res, next) {
  try {
    const { facilityId, name, code, level, purpose, capacity = 8, targetUtilizationPct = 82 } = req.body;
    if (!facilityId || !name || !code || !level) {
      res.status(400);
      throw new Error('facilityId, name, code, and level are required.');
    }

    const cap = Math.max(4, Math.min(24, Number(capacity) || 8));
    const upperCode = code.trim().toUpperCase();

    const block = await ParkingBlock.create({
      facilityId,
      name: name.trim(),
      code: upperCode,
      level: level.trim(),
      purpose: purpose || 'General Short-Term',
      capacity: cap,
      targetUtilizationPct: Number(targetUtilizationPct) || 82,
    });

    const slotsPayload = Array.from({ length: cap }, (_, i) => ({
      facilityId,
      blockId: block._id,
      slotCode: `${upperCode}-${String(i + 1).padStart(2, '0')}`,
      rowLabel: i < Math.ceil(cap / 2) ? 'R1' : 'R2',
      positionIndex: (i % Math.ceil(cap / 2)) + 1,
      slotType: purpose === 'EV & Eco' && i < 2 ? 'ev' : 'standard',
      status: 'available',
      isCovered: true,
    }));

    await ParkingSlot.insertMany(slotsPayload);
    await ParkingFacility.findByIdAndUpdate(facilityId, { $inc: { totalSlots: cap } });

    res.status(201).json({ success: true, data: block });
  } catch (err) {
    next(err);
  }
}

export async function updateBlock(req, res, next) {
  try {
    const updates = {};
    const allowed = ['name', 'level', 'purpose', 'targetUtilizationPct', 'autoPlanEnabled'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const block = await ParkingBlock.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!block) {
      res.status(404);
      throw new Error('Parking block not found.');
    }

    res.json({ success: true, data: block });
  } catch (err) {
    next(err);
  }
}
