const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate } = require('../middleware/auth');
const { validate, createFolioItemSchema } = require('../validators');

router.use(authenticate);

router.get('/:id/folio', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const reservation = await prisma.reservation.findFirst({
      where: { id: req.params.id, hotelId },
      select: { id: true, totalAmount: true },
    });
    if (!reservation) return error(res, 'Reservation not found.', 404);

    const items = await prisma.folioItem.findMany({
      where: { reservationId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    const chargesTotal = items.reduce((sum, i) => sum + i.amount, 0);

    return success(res, {
      reservationId: reservation.id,
      baseAmount: reservation.totalAmount,
      chargesTotal,
      grandTotal: reservation.totalAmount + chargesTotal,
      items,
    });
  } catch (err) { next(err); }
});

router.post('/:id/folio', validate(createFolioItemSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const reservation = await prisma.reservation.findFirst({ where: { id: req.params.id, hotelId } });
    if (!reservation) return error(res, 'Reservation not found.', 404);
    if (['CHECKED_OUT', 'CANCELLED'].includes(reservation.status)) {
      return error(res, `Cannot add charges to a ${reservation.status.toLowerCase()} reservation.`, 400);
    }
    const item = await prisma.folioItem.create({ data: { reservationId: req.params.id, ...req.body } });
    return success(res, item, 201);
  } catch (err) { next(err); }
});

router.delete('/:id/folio/:itemId', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const reservation = await prisma.reservation.findFirst({ where: { id: req.params.id, hotelId } });
    if (!reservation) return error(res, 'Reservation not found.', 404);
    const item = await prisma.folioItem.findFirst({ where: { id: req.params.itemId, reservationId: req.params.id } });
    if (!item) return error(res, 'Folio item not found.', 404);
    await prisma.folioItem.delete({ where: { id: req.params.itemId } });
    return success(res, { message: 'Folio item deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
