const router = require('express').Router();
const prisma = require('../lib/prisma');
const { success, error } = require('../utils/response');
const { authenticate } = require('../middleware/auth');
const { validate, createHousekeepingTaskSchema, updateHousekeepingTaskSchema } = require('../validators');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { hotelId, userId, role } = req.user;
    const { status, roomId, date } = req.query;

    const where = { hotelId };
    if (status) where.status = status;
    if (roomId) where.roomId = roomId;

    // HOUSEKEEPING staff only see their own assigned tasks
    if (role === 'HOUSEKEEPING') {
      where.assignedTo = userId;
    }

    // Default to today's tasks (housekeepers cannot widen this)
    const targetDate = date && role !== 'HOUSEKEEPING' ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay   = new Date(targetDate); endOfDay.setHours(23, 59, 59, 999);
    where.scheduledAt = { gte: startOfDay, lte: endOfDay };

    const tasks = await prisma.housekeepingTask.findMany({
      where,
      include: {
        room: { select: { id: true, number: true, floor: true, status: true } },
        assignee: { select: { id: true, name: true } },
      },
      orderBy: [{ priority: 'desc' }, { scheduledAt: 'asc' }],
    });

    return success(res, tasks);
  } catch (err) { next(err); }
});

router.post('/', validate(createHousekeepingTaskSchema), async (req, res, next) => {
  try {
    const { hotelId } = req.user;
    const { roomId, assignedTo, priority, notes, scheduledAt } = req.body;

    const room = await prisma.room.findFirst({ where: { id: roomId, hotelId } });
    if (!room) return error(res, 'Room not found.', 404);

    if (assignedTo) {
      const user = await prisma.user.findFirst({ where: { id: assignedTo, hotelId } });
      if (!user) return error(res, 'Assigned user not found.', 404);
    }

    const task = await prisma.housekeepingTask.create({
      data: {
        hotelId,
        roomId,
        assignedTo: assignedTo || null,
        priority,
        notes,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
      },
      include: {
        room: { select: { id: true, number: true, floor: true } },
        assignee: { select: { id: true, name: true } },
      },
    });

    return success(res, task, 201);
  } catch (err) { next(err); }
});

router.patch('/:id', validate(updateHousekeepingTaskSchema), async (req, res, next) => {
  try {
    const { hotelId, userId, role } = req.user;
    const existing = await prisma.housekeepingTask.findFirst({ where: { id: req.params.id, hotelId } });
    if (!existing) return error(res, 'Task not found.', 404);

    // Housekeeping staff can only update tasks assigned to them, and only status/notes
    if (role === 'HOUSEKEEPING') {
      if (existing.assignedTo !== userId) {
        return error(res, 'You can only update your own tasks.', 403);
      }
      // Strip fields they shouldn't change
      const { status, notes } = req.body;
      req.body = { ...(status && { status }), ...(notes !== undefined && { notes }) };
    }

    const data = { ...req.body };
    if (data.status === 'DONE') {
      data.completedAt = new Date();
      await prisma.room.update({ where: { id: existing.roomId }, data: { status: 'AVAILABLE' } });
    }
    if (data.status === 'IN_PROGRESS' && !existing.completedAt) {
      // Mark room as OCCUPIED during cleaning
      await prisma.room.update({ where: { id: existing.roomId }, data: { status: 'DIRTY' } });
    }

    const task = await prisma.housekeepingTask.update({
      where: { id: req.params.id },
      data,
      include: {
        room: { select: { id: true, number: true, floor: true, status: true } },
        assignee: { select: { id: true, name: true } },
      },
    });

    return success(res, task);
  } catch (err) { next(err); }
});


module.exports = router;
