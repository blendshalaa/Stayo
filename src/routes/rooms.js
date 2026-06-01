const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate } = require('../middleware/auth');
const { validate, updateRoomStatusSchema } = require('../validators');

// All room routes are protected
router.use(authenticate);

// ─── GET /rooms ─────────────────────────────────────────────
// List all rooms with current status + active reservation if any
router.get('/', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { status, floor, roomTypeId } = req.query;

    const where = { hotelId };
    if (status) where.status = status;
    if (floor) where.floor = parseInt(floor, 10);
    if (roomTypeId) where.roomTypeId = roomTypeId;

    const rooms = await prisma.room.findMany({
      where,
      include: {
        roomType: { select: { id: true, name: true, basePrice: true, maxOccupancy: true } },
        reservations: {
          where: {
            status: { in: ['CONFIRMED', 'CHECKED_IN'] },
            checkIn: { lte: new Date() },
            checkOut: { gte: new Date() },
          },
          include: {
            guest: { select: { id: true, firstName: true, lastName: true } },
          },
          take: 1,
        },
      },
      orderBy: [{ floor: 'asc' }, { number: 'asc' }],
    });

    // Flatten active reservation
    const result = rooms.map((room) => ({
      ...room,
      activeReservation: room.reservations[0] || null,
      reservations: undefined,
    }));

    return success(res, result);
  } catch (err) {
    next(err);
  }
});

// ─── GET /rooms/availability ────────────────────────────────
// Returns available rooms for a date range
router.get('/availability', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { checkIn, checkOut } = req.query;

    if (!checkIn || !checkOut) {
      return error(res, 'checkIn and checkOut query params are required.', 400);
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (checkInDate >= checkOutDate) {
      return error(res, 'checkIn must be before checkOut.', 400);
    }

    // Find rooms that DO NOT have a conflicting reservation
    const rooms = await prisma.room.findMany({
      where: {
        hotelId,
        status: { in: ['AVAILABLE', 'DIRTY'] }, // DIRTY rooms can be cleaned before check-in
        reservations: {
          none: {
            status: { in: ['CONFIRMED', 'CHECKED_IN'] },
            checkIn: { lt: checkOutDate },
            checkOut: { gt: checkInDate },
          },
        },
      },
      include: {
        roomType: { select: { id: true, name: true, basePrice: true, maxOccupancy: true, amenities: true } },
      },
      orderBy: [{ floor: 'asc' }, { number: 'asc' }],
    });

    return success(res, rooms);
  } catch (err) {
    next(err);
  }
});

// ─── GET /rooms/:id ─────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const room = await prisma.room.findFirst({
      where: { id: req.params.id, hotelId },
      include: {
        roomType: true,
        reservations: {
          orderBy: { checkIn: 'desc' },
          take: 10,
          include: {
            guest: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        housekeepingTasks: {
          orderBy: { scheduledAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!room) {
      return error(res, 'Room not found.', 404);
    }

    return success(res, room);
  } catch (err) {
    next(err);
  }
});

// ─── PATCH /rooms/:id/status ────────────────────────────────
// Update room status (used by housekeeping & front desk)
router.patch('/:id/status', validate(updateRoomStatusSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { status, notes } = req.body;

    // Ensure room belongs to this hotel
    const existing = await prisma.room.findFirst({ where: { id: req.params.id, hotelId } });
    if (!existing) {
      return error(res, 'Room not found.', 404);
    }

    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: { status, ...(notes !== undefined && { notes }) },
      include: { roomType: { select: { id: true, name: true } } },
    });

    return success(res, room);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
