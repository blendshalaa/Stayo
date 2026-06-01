const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate } = require('../middleware/auth');
const { validate, registerSchema, loginSchema } = require('../validators');

// ─── POST /auth/register ───────────────────────────────────
// Creates a new hotel + admin user in a single transaction
router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { hotelName, address, city, country, timezone, currency, userName, email, password } = req.body;

    // Check if email already exists globally
    const existing = await prisma.user.findFirst({ where: { email } });
    if (existing) {
      return error(res, 'Email is already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await prisma.$transaction(async (tx) => {
      const hotel = await tx.hotel.create({
        data: { name: hotelName, address, city, country, timezone, currency },
      });

      const user = await tx.user.create({
        data: {
          hotelId: hotel.id,
          name: userName,
          email,
          passwordHash,
          role: 'ADMIN',
        },
      });

      return { hotel, user };
    });

    const token = jwt.sign(
      { userId: result.user.id, hotelId: result.hotel.id, role: result.user.role, email: result.user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return success(res, {
      token,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
      },
      hotel: {
        id: result.hotel.id,
        name: result.hotel.name,
      },
    }, 201);
  } catch (err) {
    next(err);
  }
});

// ─── POST /auth/login ──────────────────────────────────────
router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findFirst({
      where: { email },
      include: { hotel: { select: { id: true, name: true } } },
    });

    if (!user) {
      return error(res, 'Invalid email or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return error(res, 'Invalid email or password.', 401);
    }

    const token = jwt.sign(
      { userId: user.id, hotelId: user.hotelId, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return success(res, {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      hotel: user.hotel,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /auth/me ───────────────────────────────────────────
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        hotel: { select: { id: true, name: true, city: true, country: true, timezone: true, currency: true } },
      },
    });

    if (!user) {
      return error(res, 'User not found.', 404);
    }

    return success(res, user);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
