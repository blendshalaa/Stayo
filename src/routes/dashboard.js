const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success } = require('../utils/response');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/stats', async (req, res, next) => {
  try {
    const { hotelId } = req.user;

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const [
      totalRooms,
      occupiedRooms,
      todayArrivals,
      todayDepartures,
      todayRevenue,
      recentReservations,
      roomsByStatus,
    ] = await Promise.all([
      // Total rooms
      prisma.room.count({ where: { hotelId } }),
      // Occupied rooms
      prisma.room.count({ where: { hotelId, status: 'OCCUPIED' } }),
      // Today's arrivals (check-ins scheduled for today)
      prisma.reservation.count({
        where: {
          hotelId,
          checkIn: { gte: startOfDay, lte: endOfDay },
          status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        },
      }),
      // Today's departures (check-outs scheduled for today)
      prisma.reservation.count({
        where: {
          hotelId,
          checkOut: { gte: startOfDay, lte: endOfDay },
          status: { in: ['CHECKED_IN', 'CHECKED_OUT'] },
        },
      }),
      // Revenue today (from invoices paid today)
      prisma.invoice.aggregate({
        _sum: { paidAmount: true },
        where: {
          reservation: { hotelId },
          paidAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
      // Recent reservations
      prisma.reservation.findMany({
        where: { hotelId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          guest: { select: { firstName: true, lastName: true } },
          room: { select: { number: true } },
        },
      }),
      // Rooms grouped by status
      prisma.room.groupBy({
        by: ['status'],
        where: { hotelId },
        _count: { id: true },
      }),
    ]);

    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    const statusMap = {};
    roomsByStatus.forEach((s) => { statusMap[s.status] = s._count.id; });

    return success(res, {
      overview: {
        totalRooms,
        occupiedRooms,
        availableRooms: statusMap.AVAILABLE || 0,
        dirtyRooms: statusMap.DIRTY || 0,
        outOfOrder: statusMap.OUT_OF_ORDER || 0,
        occupancyRate: `${occupancyRate}%`,
      },
      today: {
        arrivals: todayArrivals,
        departures: todayDepartures,
        revenue: todayRevenue._sum.paidAmount || 0,
      },
      recentReservations,
    });
  } catch (err) { next(err); }
});


// ─── GET /dashboard/today ─────────────────────────────────
// Full arrival + departure lists for the Front Desk view
router.get('/today', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const now = new Date();
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay   = new Date(now); endOfDay.setHours(23, 59, 59, 999);

    const guestRoom = {
      guest: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, nationality: true } },
      room:  { select: { id: true, number: true, floor: true, roomType: { select: { name: true, basePrice: true } } } },
    };

    const [arrivals, departures, inHouse, roomCounts] = await Promise.all([
      // Today's expected arrivals (CONFIRMED, checkIn today)
      prisma.reservation.findMany({
        where: { hotelId, status: 'CONFIRMED', checkIn: { gte: startOfDay, lte: endOfDay } },
        include: guestRoom,
        orderBy: { checkIn: 'asc' },
      }),
      // Today's expected departures (CHECKED_IN, checkOut today)
      prisma.reservation.findMany({
        where: { hotelId, status: 'CHECKED_IN', checkOut: { gte: startOfDay, lte: endOfDay } },
        include: guestRoom,
        orderBy: { checkOut: 'asc' },
      }),
      // Currently in-house count
      prisma.reservation.count({ where: { hotelId, status: 'CHECKED_IN' } }),
      // Room status breakdown
      prisma.room.groupBy({ by: ['status'], where: { hotelId }, _count: { id: true } }),
    ]);

    const counts = {};
    roomCounts.forEach((s) => { counts[s.status] = s._count.id; });

    return success(res, {
      arrivals,
      departures,
      stats: {
        inHouse,
        arrivalsCount: arrivals.length,
        departuresCount: departures.length,
        available: counts.AVAILABLE || 0,
        dirty: counts.DIRTY || 0,
      },
    });
  } catch (err) { next(err); }
});


// ─── GET /dashboard/search?q= ────────────────────────────
router.get('/search', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const q = (req.query.q || '').trim();
    if (q.length < 2) return success(res, { rooms: [], guests: [], reservations: [] });

    const [rooms, guests, reservations] = await Promise.all([
      prisma.room.findMany({
        where: { hotelId, number: { contains: q, mode: 'insensitive' } },
        include: { roomType: { select: { name: true } } },
        take: 5,
      }),
      prisma.guest.findMany({
        where: {
          hotelId,
          OR: [
            { firstName: { contains: q, mode: 'insensitive' } },
            { lastName:  { contains: q, mode: 'insensitive' } },
            { email:     { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
      }),
      prisma.reservation.findMany({
        where: {
          hotelId,
          OR: [
            { guest: { firstName: { contains: q, mode: 'insensitive' } } },
            { guest: { lastName:  { contains: q, mode: 'insensitive' } } },
            { room:  { number:    { contains: q, mode: 'insensitive' } } },
          ],
        },
        include: {
          guest: { select: { firstName: true, lastName: true } },
          room:  { select: { number: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    return success(res, { rooms, guests, reservations });
  } catch (err) { next(err); }
});


router.get('/analytics', async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const days = Math.min(parseInt(req.query.days || '30', 10), 365);

    const to   = new Date(); to.setHours(23, 59, 59, 999);
    const from = new Date(to);
    from.setDate(from.getDate() - days + 1);
    from.setHours(0, 0, 0, 0);

    const [totalRooms, reservations] = await Promise.all([
      prisma.room.count({ where: { hotelId } }),
      prisma.reservation.findMany({
        where: {
          hotelId,
          status: { notIn: ['CANCELLED', 'NO_SHOW'] },
          AND: [{ checkIn: { lt: to } }, { checkOut: { gte: from } }],
        },
        include: {
          room: { select: { roomType: { select: { name: true } } } },
        },
      }),
    ]);

    // ── Build per-day arrays ──────────────────────────────
    const dailyOccupancy = [];
    const dailyRevenue   = [];

    for (let i = 0; i < days; i++) {
      const dayStart = new Date(from); dayStart.setDate(from.getDate() + i); dayStart.setHours(0,0,0,0);
      const dayEnd   = new Date(dayStart); dayEnd.setHours(23, 59, 59, 999);

      const occupied = reservations.filter(r =>
        new Date(r.checkIn) <= dayEnd && new Date(r.checkOut) > dayStart
      ).length;

      const revenue = reservations
        .filter(r => { const ci = new Date(r.checkIn); return ci >= dayStart && ci <= dayEnd; })
        .reduce((s, r) => s + r.totalAmount, 0);

      const label = dayStart.toISOString().split('T')[0];
      dailyOccupancy.push({ date: label, occupied, total: totalRooms, rate: totalRooms > 0 ? Math.round((occupied / totalRooms) * 100) : 0 });
      dailyRevenue.push({ date: label, revenue });
    }

    // ── KPIs ─────────────────────────────────────────────
    const totalRevenue = reservations.reduce((s, r) => s + r.totalAmount, 0);
    const totalNights  = reservations.reduce((s, r) => {
      const n = Math.round((new Date(r.checkOut) - new Date(r.checkIn)) / 86_400_000);
      return s + Math.max(n, 1);
    }, 0);
    const adr    = totalNights > 0 ? Math.round(totalRevenue / totalNights) : 0;
    const revpar = totalRooms > 0 && days > 0 ? Math.round(totalRevenue / (totalRooms * days)) : 0;
    const avgOcc = dailyOccupancy.length > 0
      ? Math.round(dailyOccupancy.reduce((s, d) => s + d.rate, 0) / dailyOccupancy.length)
      : 0;

    // ── By room type ──────────────────────────────────────
    const typeMap = new Map();
    for (const r of reservations) {
      const name = r.room?.roomType?.name || 'Unknown';
      if (!typeMap.has(name)) typeMap.set(name, { name, revenue: 0, nights: 0, count: 0 });
      const nights = Math.max(Math.round((new Date(r.checkOut) - new Date(r.checkIn)) / 86_400_000), 1);
      const e = typeMap.get(name);
      e.revenue += r.totalAmount; e.nights += nights; e.count++;
    }
    const byRoomType = [...typeMap.values()]
      .map(t => ({ ...t, avgRate: t.nights > 0 ? Math.round(t.revenue / t.nights) : 0 }))
      .sort((a, b) => b.revenue - a.revenue);

    return success(res, {
      period: { days, from: from.toISOString(), to: to.toISOString() },
      kpis: { totalRevenue, adr, revpar, avgOccupancy: avgOcc, totalNights, totalReservations: reservations.length },
      dailyOccupancy,
      dailyRevenue,
      byRoomType,
    });
  } catch (err) { next(err); }
});

module.exports = router;
