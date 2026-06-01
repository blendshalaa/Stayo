const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createReservationSchema, updateReservationSchema } = require('../validators');

router.use(authenticate);

// ─── GET /reservations ──────────────────────────────────────
// List with filters: status, date range, source
router.get('/', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { status, source, from, to, page = 1, limit = 20 } = req.query;

    const where = { hotelId };
    if (status) where.status = status;
    if (source) where.source = source;
    // Overlap filter: reservation overlaps [from, to] if checkIn < to AND checkOut > from
    if (from && to) {
      where.AND = [
        { checkIn: { lt: new Date(to) } },
        { checkOut: { gte: new Date(from) } },
      ];
    } else if (from) {
      where.checkOut = { gt: new Date(from) };
    } else if (to) {
      where.checkIn = { lt: new Date(to) };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [reservations, total] = await Promise.all([
      prisma.reservation.findMany({
        where,
        include: {
          guest: { select: { id: true, firstName: true, lastName: true, email: true } },
          room: { select: { id: true, number: true, floor: true, roomType: { select: { name: true } } } },
        },
        orderBy: { checkIn: 'desc' },
        skip,
        take: parseInt(limit, 10),
      }),
      prisma.reservation.count({ where }),
    ]);

    return success(res, {
      reservations,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /reservations ─────────────────────────────────────
router.post('/', validate(createReservationSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { guestId, roomId, checkIn, checkOut, adults, children, source, totalAmount, notes } = req.body;

    // Verify guest belongs to hotel
    const guest = await prisma.guest.findFirst({ where: { id: guestId, hotelId } });
    if (!guest) return error(res, 'Guest not found.', 404);

    // Verify room belongs to hotel
    const room = await prisma.room.findFirst({ where: { id: roomId, hotelId } });
    if (!room) return error(res, 'Room not found.', 404);

    // Check for overlapping reservations
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    const conflict = await prisma.reservation.findFirst({
      where: {
        roomId,
        status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        checkIn: { lt: checkOutDate },
        checkOut: { gt: checkInDate },
      },
    });

    if (conflict) {
      return error(res, 'Room is not available for the selected dates.', 409);
    }

    const reservation = await prisma.reservation.create({
      data: {
        hotelId,
        guestId,
        roomId,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        adults,
        children,
        source,
        totalAmount,
        notes,
      },
      include: {
        guest: { select: { id: true, firstName: true, lastName: true } },
        room: { select: { id: true, number: true, roomType: { select: { name: true } } } },
      },
    });

    return success(res, reservation, 201);
  } catch (err) {
    next(err);
  }
});

// ─── GET /reservations/:id ──────────────────────────────────
// Full detail with guest, room, folio items, invoice
router.get('/:id', async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const reservation = await prisma.reservation.findFirst({
      where: { id: req.params.id, hotelId },
      include: {
        guest: true,
        room: { include: { roomType: true } },
        folioItems: { orderBy: { createdAt: 'asc' } },
        invoice: true,
      },
    });

    if (!reservation) {
      return error(res, 'Reservation not found.', 404);
    }

    return success(res, reservation);
  } catch (err) {
    next(err);
  }
});

// ─── PATCH /reservations/:id ────────────────────────────────
router.patch('/:id', validate(updateReservationSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const existing = await prisma.reservation.findFirst({ where: { id: req.params.id, hotelId } });
    if (!existing) return error(res, 'Reservation not found.', 404);

    if (['CHECKED_OUT', 'CANCELLED'].includes(existing.status)) {
      return error(res, `Cannot update a ${existing.status.toLowerCase()} reservation.`, 400);
    }

    const data = { ...req.body };
    if (data.checkIn) data.checkIn = new Date(data.checkIn);
    if (data.checkOut) data.checkOut = new Date(data.checkOut);

    const reservation = await prisma.reservation.update({
      where: { id: req.params.id },
      data,
      include: {
        guest: { select: { id: true, firstName: true, lastName: true } },
        room: { select: { id: true, number: true } },
      },
    });

    return success(res, reservation);
  } catch (err) {
    next(err);
  }
});

// ─── POST /reservations/:id/check-in ────────────────────────
// Atomic: set reservation CHECKED_IN + room OCCUPIED
router.post('/:id/check-in', async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const reservation = await prisma.reservation.findFirst({
      where: { id: req.params.id, hotelId },
    });

    if (!reservation) return error(res, 'Reservation not found.', 404);
    if (reservation.status !== 'CONFIRMED') {
      return error(res, `Cannot check in a reservation with status: ${reservation.status}.`, 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.reservation.update({
        where: { id: req.params.id },
        data: { status: 'CHECKED_IN' },
        include: {
          guest: { select: { id: true, firstName: true, lastName: true } },
          room: { select: { id: true, number: true } },
        },
      });

      await tx.room.update({
        where: { id: reservation.roomId },
        data: { status: 'OCCUPIED' },
      });

      return updated;
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
});

// ─── POST /reservations/:id/check-out ───────────────────────
// Atomic: set reservation CHECKED_OUT + room DIRTY + generate invoice
router.post('/:id/check-out', async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const reservation = await prisma.reservation.findFirst({
      where: { id: req.params.id, hotelId },
      include: { folioItems: true, invoice: true },
    });

    if (!reservation) return error(res, 'Reservation not found.', 404);
    if (reservation.status !== 'CHECKED_IN') {
      return error(res, `Cannot check out a reservation with status: ${reservation.status}.`, 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      // Update reservation
      const updated = await tx.reservation.update({
        where: { id: req.params.id },
        data: { status: 'CHECKED_OUT' },
        include: {
          guest: { select: { id: true, firstName: true, lastName: true } },
          room: { select: { id: true, number: true } },
          folioItems: true,
        },
      });

      // Set room to DIRTY
      await tx.room.update({
        where: { id: reservation.roomId },
        data: { status: 'DIRTY' },
      });

      // Calculate total from folio items + base reservation amount
      const folioTotal = reservation.folioItems.reduce((sum, item) => sum + item.amount, 0);
      const totalAmount = reservation.totalAmount + folioTotal;

      // Generate invoice if one doesn't exist
      let invoice;
      if (!reservation.invoice) {
        invoice = await tx.invoice.create({
          data: {
            reservationId: reservation.id,
            totalAmount,
            status: 'PENDING',
          },
        });
      } else {
        invoice = await tx.invoice.update({
          where: { id: reservation.invoice.id },
          data: { totalAmount },
        });
      }

      // Auto-create housekeeping task for the room
      await tx.housekeepingTask.create({
        data: {
          hotelId,
          roomId: reservation.roomId,
          status: 'PENDING',
          priority: 'HIGH',
          notes: `Post-checkout cleaning for Room ${updated.room.number}`,
        },
      });

      return { ...updated, invoice };
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /reservations/:id ───────────────────────────────
// Soft cancel — sets status to CANCELLED (ADMIN + MANAGER only)
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const reservation = await prisma.reservation.findFirst({ where: { id: req.params.id, hotelId } });
    if (!reservation) return error(res, 'Reservation not found.', 404);

    if (['CHECKED_OUT', 'CANCELLED'].includes(reservation.status)) {
      return error(res, `Reservation is already ${reservation.status.toLowerCase()}.`, 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.reservation.update({
        where: { id: req.params.id },
        data: { status: 'CANCELLED' },
      });

      // If the room was occupied by this reservation, free it
      if (reservation.status === 'CHECKED_IN') {
        await tx.room.update({
          where: { id: reservation.roomId },
          data: { status: 'AVAILABLE' },
        });
      }

      return cancelled;
    });

    return success(res, updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
