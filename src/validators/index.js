const { z } = require('zod');

/**
 * Middleware factory: validates req.body against a zod schema.
 */
function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      // Throw the ZodError so the centralized handler picks it up
      throw result.error;
    }
    req.body = result.data; // Use the parsed + transformed data
    next();
  };
}

// ─── AUTH SCHEMAS ───────────────────────────────────────────

const registerSchema = z.object({
  hotelName: z.string().min(1, 'Hotel name is required'),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  country: z.string().min(1, 'Country is required'),
  timezone: z.string().optional().default('UTC'),
  currency: z.string().optional().default('EUR'),
  userName: z.string().min(1, 'Your name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

// ─── ROOM SCHEMAS ───────────────────────────────────────────

const updateRoomStatusSchema = z.object({
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'DIRTY', 'OUT_OF_ORDER']),
  notes: z.string().optional(),
});

// ─── RESERVATION SCHEMAS ────────────────────────────────────

const createReservationSchema = z.object({
  guestId: z.string().uuid('Invalid guest ID'),
  roomId: z.string().uuid('Invalid room ID'),
  checkIn: z.string().datetime({ message: 'Invalid check-in date' }).or(z.string().pipe(z.coerce.date()).transform(d => d.toISOString())),
  checkOut: z.string().datetime({ message: 'Invalid check-out date' }).or(z.string().pipe(z.coerce.date()).transform(d => d.toISOString())),
  adults: z.number().int().min(1).optional().default(1),
  children: z.number().int().min(0).optional().default(0),
  source: z.enum(['DIRECT', 'BOOKING_COM', 'AIRBNB', 'WALK_IN', 'PHONE']).optional().default('DIRECT'),
  totalAmount: z.number().positive('Total amount must be positive'),
  notes: z.string().optional(),
});

const updateReservationSchema = z.object({
  checkIn: z.string().datetime().or(z.string().pipe(z.coerce.date()).transform(d => d.toISOString())).optional(),
  checkOut: z.string().datetime().or(z.string().pipe(z.coerce.date()).transform(d => d.toISOString())).optional(),
  adults: z.number().int().min(1).optional(),
  children: z.number().int().min(0).optional(),
  source: z.enum(['DIRECT', 'BOOKING_COM', 'AIRBNB', 'WALK_IN', 'PHONE']).optional(),
  totalAmount: z.number().positive().optional(),
  notes: z.string().optional(),
});

// ─── GUEST SCHEMAS ──────────────────────────────────────────

const createGuestSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  nationality: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
});

// ─── FOLIO SCHEMAS ──────────────────────────────────────────

const createFolioItemSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['ROOM', 'FOOD', 'BEVERAGE', 'SERVICE', 'OTHER']).optional().default('OTHER'),
});

// ─── INVOICE SCHEMAS ────────────────────────────────────────

const payInvoiceSchema = z.object({
  amount: z.number().positive('Payment amount must be positive'),
});

// ─── HOUSEKEEPING SCHEMAS ───────────────────────────────────

const createHousekeepingTaskSchema = z.object({
  roomId: z.string().uuid('Invalid room ID'),
  assignedTo: z.string().uuid('Invalid user ID').optional().nullable(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).optional().default('NORMAL'),
  notes: z.string().optional(),
  scheduledAt: z.string().datetime().or(z.string().pipe(z.coerce.date()).transform(d => d.toISOString())).optional(),
});

const updateHousekeepingTaskSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE']).optional(),
  assignedTo: z.string().uuid().optional().nullable(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
  notes: z.string().optional(),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  updateRoomStatusSchema,
  createReservationSchema,
  updateReservationSchema,
  createGuestSchema,
  createFolioItemSchema,
  payInvoiceSchema,
  createHousekeepingTaskSchema,
  updateHousekeepingTaskSchema,
};
