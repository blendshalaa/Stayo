const router = require('express').Router();
const prisma = require('../lib/prisma');
const bcrypt = require('bcryptjs');
const { success, error } = require('../utils/response');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// ─── GET /staff ─────────────────────────────────────────────
// List all staff members for the hotel (ADMIN & MANAGER only)
router.get('/', authorize('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const users = await prisma.user.findMany({
      where: { hotelId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { housekeepingTasks: true } },
      },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    });

    return success(res, users.map(u => ({
      ...u,
      taskCount: u._count.housekeepingTasks,
      _count: undefined,
    })));
  } catch (err) { next(err); }
});

// ─── POST /staff ────────────────────────────────────────────
// Create a new staff member (ADMIN only)
router.post('/', authorize('ADMIN'), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return error(res, 'Name, email, and password are required.', 400);
    }

    const validRoles = ['ADMIN', 'MANAGER', 'FRONT_DESK', 'HOUSEKEEPING'];
    if (role && !validRoles.includes(role)) {
      return error(res, `Invalid role. Must be one of: ${validRoles.join(', ')}`, 400);
    }

    // Check if email already exists for this hotel
    const existing = await prisma.user.findFirst({
      where: { email, hotelId },
    });
    if (existing) {
      return error(res, 'A user with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        hotelId,
        name,
        email,
        passwordHash,
        role: role || 'FRONT_DESK',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return success(res, user, 201);
  } catch (err) { next(err); }
});

// ─── PATCH /staff/:id ───────────────────────────────────────
// Update a staff member's role or name (ADMIN only)
router.patch('/:id', authorize('ADMIN'), async (req, res, next) => {
  try {
    const { hotelId, userId } = req.user;
    const { id } = req.params;
    const { name, role } = req.body;

    // Prevent self-demotion
    if (id === userId && role && role !== 'ADMIN') {
      return error(res, 'You cannot change your own role.', 400);
    }

    const user = await prisma.user.findFirst({ where: { id, hotelId } });
    if (!user) return error(res, 'Staff member not found.', 404);

    const validRoles = ['ADMIN', 'MANAGER', 'FRONT_DESK', 'HOUSEKEEPING'];
    if (role && !validRoles.includes(role)) {
      return error(res, `Invalid role. Must be one of: ${validRoles.join(', ')}`, 400);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(role !== undefined && { role }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return success(res, updated);
  } catch (err) { next(err); }
});

// ─── PATCH /staff/:id/password ──────────────────────────────
// Reset a staff member's password (ADMIN only)
router.patch('/:id/password', authorize('ADMIN'), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return error(res, 'Password must be at least 6 characters.', 400);
    }

    const user = await prisma.user.findFirst({ where: { id, hotelId } });
    if (!user) return error(res, 'Staff member not found.', 404);

    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id }, data: { passwordHash } });

    return success(res, { message: 'Password updated.' });
  } catch (err) { next(err); }
});

// ─── DELETE /staff/:id ──────────────────────────────────────
// Remove a staff member (ADMIN only, can't self-delete)
router.delete('/:id', authorize('ADMIN'), async (req, res, next) => {
  try {
    const { hotelId, userId } = req.user;
    const { id } = req.params;

    if (id === userId) {
      return error(res, 'You cannot delete your own account.', 400);
    }

    const user = await prisma.user.findFirst({ where: { id, hotelId } });
    if (!user) return error(res, 'Staff member not found.', 404);

    await prisma.user.delete({ where: { id } });
    return success(res, { message: 'Staff member removed.' });
  } catch (err) { next(err); }
});

module.exports = router;
