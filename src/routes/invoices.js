const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate } = require('../middleware/auth');
const { validate, payInvoiceSchema } = require('../validators');

router.use(authenticate);

router.get('/:id', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const invoice = await prisma.invoice.findFirst({
      where: { id: req.params.id, reservation: { hotelId } },
      include: {
        reservation: {
          include: {
            guest: { select: { id: true, firstName: true, lastName: true, email: true } },
            room: { select: { id: true, number: true, roomType: { select: { name: true } } } },
            folioItems: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
    });
    if (!invoice) return error(res, 'Invoice not found.', 404);
    return success(res, invoice);
  } catch (err) { next(err); }
});

router.patch('/:id/pay', validate(payInvoiceSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { amount } = req.body;

    const invoice = await prisma.invoice.findFirst({
      where: { id: req.params.id },
      include: { reservation: { select: { hotelId: true } } },
    });
    if (!invoice || invoice.reservation.hotelId !== hotelId) {
      return error(res, 'Invoice not found.', 404);
    }
    if (invoice.status === 'PAID') return error(res, 'Invoice is already fully paid.', 400);

    const newPaidAmount = invoice.paidAmount + amount;
    const remaining = invoice.totalAmount - newPaidAmount;
    let newStatus;
    if (remaining <= 0) {
      newStatus = 'PAID';
    } else {
      newStatus = 'PARTIALLY_PAID';
    }

    const updated = await prisma.invoice.update({
      where: { id: req.params.id },
      data: {
        paidAmount: Math.min(newPaidAmount, invoice.totalAmount),
        status: newStatus,
        ...(newStatus === 'PAID' && { paidAt: new Date() }),
      },
    });

    return success(res, updated);
  } catch (err) { next(err); }
});

module.exports = router;
