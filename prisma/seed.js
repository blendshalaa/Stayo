const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.housekeepingTask.deleteMany();
  await prisma.folioItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.room.deleteMany();
  await prisma.roomType.deleteMany();
  await prisma.user.deleteMany();
  await prisma.hotel.deleteMany();

  // ─── HOTEL ──────────────────────────────────────────────────
  const hotel = await prisma.hotel.create({
    data: {
      name: 'Grand Stayo Resort & Spa',
      address: '123 Seaside Boulevard',
      city: 'Pristina',
      country: 'Kosovo',
      timezone: 'Europe/Belgrade',
      currency: 'EUR',
    },
  });
  console.log(`✅ Hotel: ${hotel.name}`);

  // ─── ADMIN USER ─────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.create({
    data: {
      hotelId: hotel.id,
      name: 'Admin User',
      email: 'admin@stayo.com',
      passwordHash,
      role: 'ADMIN',
    },
  });

  const housekeeper = await prisma.user.create({
    data: {
      hotelId: hotel.id,
      name: 'Housekeeper One',
      email: 'housekeeper@stayo.com',
      passwordHash: await bcrypt.hash('house123', 12),
      role: 'HOUSEKEEPING',
    },
  });
  console.log(`✅ Users: admin + housekeeper`);

  // ─── ROOM TYPES ─────────────────────────────────────────────
  const roomTypes = await Promise.all([
    prisma.roomType.create({
      data: {
        hotelId: hotel.id, name: 'Standard Single', description: 'Cozy single room with city view',
        basePrice: 75, maxOccupancy: 1,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Mini Fridge'],
      },
    }),
    prisma.roomType.create({
      data: {
        hotelId: hotel.id, name: 'Standard Double', description: 'Comfortable double room',
        basePrice: 120, maxOccupancy: 2,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Mini Fridge', 'Coffee Maker'],
      },
    }),
    prisma.roomType.create({
      data: {
        hotelId: hotel.id, name: 'Deluxe Suite', description: 'Spacious suite with living area',
        basePrice: 220, maxOccupancy: 3,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Mini Bar', 'Coffee Maker', 'Bathrobe', 'Room Service'],
      },
    }),
    prisma.roomType.create({
      data: {
        hotelId: hotel.id, name: 'Family Room', description: 'Large room with extra beds for families',
        basePrice: 180, maxOccupancy: 4,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Mini Fridge', 'Extra Beds', 'Baby Crib'],
      },
    }),
    prisma.roomType.create({
      data: {
        hotelId: hotel.id, name: 'Presidential Suite', description: 'Luxury top-floor suite with panoramic view',
        basePrice: 450, maxOccupancy: 2,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Mini Bar', 'Jacuzzi', 'Bathrobe', 'Room Service', 'Butler', 'Balcony'],
      },
    }),
  ]);
  console.log(`✅ Room Types: ${roomTypes.length}`);

  // ─── ROOMS (20 total) ──────────────────────────────────────
  const roomData = [];
  // 4 Standard Single (Floor 1)
  for (let i = 1; i <= 4; i++) roomData.push({ hotelId: hotel.id, roomTypeId: roomTypes[0].id, number: `1${String(i).padStart(2, '0')}`, floor: 1, status: 'AVAILABLE' });
  // 6 Standard Double (Floor 2)
  for (let i = 1; i <= 6; i++) roomData.push({ hotelId: hotel.id, roomTypeId: roomTypes[1].id, number: `2${String(i).padStart(2, '0')}`, floor: 2, status: 'AVAILABLE' });
  // 4 Deluxe Suite (Floor 3)
  for (let i = 1; i <= 4; i++) roomData.push({ hotelId: hotel.id, roomTypeId: roomTypes[2].id, number: `3${String(i).padStart(2, '0')}`, floor: 3, status: 'AVAILABLE' });
  // 4 Family Room (Floor 4)
  for (let i = 1; i <= 4; i++) roomData.push({ hotelId: hotel.id, roomTypeId: roomTypes[3].id, number: `4${String(i).padStart(2, '0')}`, floor: 4, status: 'AVAILABLE' });
  // 2 Presidential Suite (Floor 5)
  for (let i = 1; i <= 2; i++) roomData.push({ hotelId: hotel.id, roomTypeId: roomTypes[4].id, number: `5${String(i).padStart(2, '0')}`, floor: 5, status: 'AVAILABLE' });

  const rooms = [];
  for (const rd of roomData) {
    rooms.push(await prisma.room.create({ data: rd }));
  }
  console.log(`✅ Rooms: ${rooms.length}`);

  // ─── GUESTS (10) ───────────────────────────────────────────
  const guestData = [
    { firstName: 'John', lastName: 'Smith', email: 'john.smith@email.com', phone: '+38344111222', nationality: 'US', idNumber: 'US12345' },
    { firstName: 'Maria', lastName: 'Garcia', email: 'maria.g@email.com', phone: '+38344222333', nationality: 'ES', idNumber: 'ES67890' },
    { firstName: 'Hans', lastName: 'Mueller', email: 'hans.m@email.com', phone: '+38344333444', nationality: 'DE', idNumber: 'DE11111' },
    { firstName: 'Yuki', lastName: 'Tanaka', email: 'yuki.t@email.com', phone: '+38344444555', nationality: 'JP', idNumber: 'JP22222' },
    { firstName: 'Fatima', lastName: 'Al-Hassan', email: 'fatima.h@email.com', phone: '+38344555666', nationality: 'AE', idNumber: 'AE33333' },
    { firstName: 'Luca', lastName: 'Rossi', email: 'luca.r@email.com', phone: '+38344666777', nationality: 'IT', idNumber: 'IT44444' },
    { firstName: 'Emma', lastName: 'Wilson', email: 'emma.w@email.com', phone: '+38344777888', nationality: 'GB', idNumber: 'GB55555' },
    { firstName: 'Arben', lastName: 'Krasniqi', email: 'arben.k@email.com', phone: '+38344888999', nationality: 'XK', idNumber: 'XK66666' },
    { firstName: 'Sophie', lastName: 'Dubois', email: 'sophie.d@email.com', phone: '+38344999000', nationality: 'FR', idNumber: 'FR77777' },
    { firstName: 'Chen', lastName: 'Wei', email: 'chen.w@email.com', phone: '+38344000111', nationality: 'CN', idNumber: 'CN88888' },
  ];

  const guests = [];
  for (const g of guestData) {
    guests.push(await prisma.guest.create({ data: { hotelId: hotel.id, ...g } }));
  }
  console.log(`✅ Guests: ${guests.length}`);

  // ─── RESERVATIONS ──────────────────────────────────────────
  const now = new Date();
  const day = (offset) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    d.setHours(14, 0, 0, 0);
    return d;
  };

  const reservations = await Promise.all([
    // Currently checked in
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[0].id, roomId: rooms[4].id,
        checkIn: day(-2), checkOut: day(1), status: 'CHECKED_IN',
        adults: 2, children: 0, source: 'DIRECT', totalAmount: 360,
      },
    }),
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[1].id, roomId: rooms[10].id,
        checkIn: day(-1), checkOut: day(3), status: 'CHECKED_IN',
        adults: 2, children: 1, source: 'BOOKING_COM', totalAmount: 880,
      },
    }),
    // Confirmed future
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[2].id, roomId: rooms[5].id,
        checkIn: day(0), checkOut: day(4), status: 'CONFIRMED',
        adults: 2, children: 0, source: 'AIRBNB', totalAmount: 480,
      },
    }),
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[3].id, roomId: rooms[14].id,
        checkIn: day(1), checkOut: day(5), status: 'CONFIRMED',
        adults: 1, children: 0, source: 'DIRECT', totalAmount: 720,
      },
    }),
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[4].id, roomId: rooms[18].id,
        checkIn: day(0), checkOut: day(2), status: 'CONFIRMED',
        adults: 2, children: 0, source: 'PHONE', totalAmount: 900,
      },
    }),
    // Past checked out
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[5].id, roomId: rooms[0].id,
        checkIn: day(-7), checkOut: day(-4), status: 'CHECKED_OUT',
        adults: 1, children: 0, source: 'WALK_IN', totalAmount: 225,
      },
    }),
    // Cancelled
    prisma.reservation.create({
      data: {
        hotelId: hotel.id, guestId: guests[6].id, roomId: rooms[6].id,
        checkIn: day(2), checkOut: day(5), status: 'CANCELLED',
        adults: 2, children: 1, source: 'BOOKING_COM', totalAmount: 360,
      },
    }),
  ]);

  // Set occupied rooms
  await prisma.room.update({ where: { id: rooms[4].id }, data: { status: 'OCCUPIED' } });
  await prisma.room.update({ where: { id: rooms[10].id }, data: { status: 'OCCUPIED' } });
  // Set one room dirty
  await prisma.room.update({ where: { id: rooms[0].id }, data: { status: 'DIRTY' } });
  console.log(`✅ Reservations: ${reservations.length}`);

  // ─── FOLIO ITEMS ───────────────────────────────────────────
  await prisma.folioItem.createMany({
    data: [
      { reservationId: reservations[0].id, description: 'Room Service - Dinner', amount: 45, type: 'FOOD' },
      { reservationId: reservations[0].id, description: 'Mini Bar', amount: 18, type: 'BEVERAGE' },
      { reservationId: reservations[1].id, description: 'Spa Treatment', amount: 120, type: 'SERVICE' },
      { reservationId: reservations[1].id, description: 'Breakfast Buffet x3', amount: 60, type: 'FOOD' },
      { reservationId: reservations[5].id, description: 'Laundry Service', amount: 15, type: 'SERVICE' },
    ],
  });
  console.log(`✅ Folio items created`);

  // ─── INVOICE ───────────────────────────────────────────────
  await prisma.invoice.create({
    data: {
      reservationId: reservations[5].id,
      totalAmount: 240,
      paidAmount: 240,
      status: 'PAID',
      paidAt: day(-4),
    },
  });
  console.log(`✅ Invoice created`);

  // ─── HOUSEKEEPING TASKS ────────────────────────────────────
  await prisma.housekeepingTask.createMany({
    data: [
      { hotelId: hotel.id, roomId: rooms[0].id, assignedTo: housekeeper.id, status: 'PENDING', priority: 'HIGH', notes: 'Post-checkout cleaning' },
      { hotelId: hotel.id, roomId: rooms[7].id, assignedTo: housekeeper.id, status: 'IN_PROGRESS', priority: 'NORMAL', notes: 'Regular daily cleaning' },
      { hotelId: hotel.id, roomId: rooms[2].id, status: 'PENDING', priority: 'LOW', notes: 'Replace towels' },
    ],
  });
  console.log(`✅ Housekeeping tasks created`);

  console.log('\n🎉 Seeding complete!');
  console.log(`\n📧 Admin login: admin@stayo.com / admin123`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
