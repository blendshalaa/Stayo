const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createGuestSchema } = require('../validators');

router.use(authenticate);

// ─── GET /guests ────────────────────────────────────────────
// Search by name or email
router.get('/', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { search, page = 1, limit = 20 } = req.query;

    const where = { hotelId };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [guests, total] = await Promise.all([
      prisma.guest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit, 10),
      }),
      prisma.guest.count({ where }),
    ]);

    return success(res, {
      guests,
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

// ─── POST /guests ───────────────────────────────────────────
router.post('/', validate(createGuestSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const guest = await prisma.guest.create({
      data: { hotelId, ...req.body },
    });

    return success(res, guest, 201);
  } catch (err) {
    next(err);
  }
});

// ─── GET /guests/:id ───────────────────────────────────────
// Profile + reservation history
router.get('/:id', async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const guest = await prisma.guest.findFirst({
      where: { id: req.params.id, hotelId },
      include: {
        reservations: {
          orderBy: { checkIn: 'desc' },
          include: {
            room: { select: { id: true, number: true, roomType: { select: { name: true } } } },
            invoice: { select: { id: true, totalAmount: true, paidAmount: true, status: true } },
          },
        },
      },
    });

    if (!guest) {
      return error(res, 'Guest not found.', 404);
    }

    // Add summary stats
    const totalStays = guest.reservations.filter((r) => r.status === 'CHECKED_OUT').length;
    const totalSpent = guest.reservations
      .filter((r) => r.invoice)
      .reduce((sum, r) => sum + (r.invoice.paidAmount || 0), 0);

    return success(res, {
      ...guest,
      stats: { totalStays, totalSpent },
    });
  } catch (err) {
    next(err);
  }
});

// ─── PATCH /guests/:id ───────────────────────────────────
router.patch('/:id', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const guest = await prisma.guest.findFirst({ where: { id: req.params.id, hotelId } });
    if (!guest) return error(res, 'Guest not found.', 404);
    const updated = await prisma.guest.update({ where: { id: req.params.id }, data: req.body });
    return success(res, updated);
  } catch (err) { next(err); }
});

// ─── DELETE /guests/:id ─────────────────────────────────
// ADMIN + MANAGER only — ensures data safety
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const guest = await prisma.guest.findFirst({ where: { id: req.params.id, hotelId } });
    if (!guest) return error(res, 'Guest not found.', 404);
    // Check for active reservations
    const active = await prisma.reservation.findFirst({
      where: { guestId: req.params.id, status: { in: ['CONFIRMED', 'CHECKED_IN'] } },
    });
    if (active) return error(res, 'Cannot delete a guest with active reservations.', 409);
    await prisma.guest.delete({ where: { id: req.params.id } });
    return success(res, { message: 'Guest deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
