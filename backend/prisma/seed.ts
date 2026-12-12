import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

function futureDays(days: number, hour = 19): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@etbs.com' },
    update: {},
    create: {
      name: 'ETBS Admin',
      email: 'admin@etbs.com',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@etbs.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@etbs.com',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Midnight Symphony Live',
      venue: 'Royal Concert Hall',
      category: 'concert',
      dateTime: futureDays(7, 20),
      ticketPrice: 75,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Full-Stack & AI Summit',
      venue: 'Metro Convention Center',
      category: 'conference',
      dateTime: futureDays(14, 9),
      ticketPrice: 149,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Champions League Exhibition',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: futureDays(21, 18),
      ticketPrice: 95,
      seatsAvailable: 500,
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Phantom Stage Play',
      venue: 'Grand Civic Theatre',
      category: 'theatre',
      dateTime: futureDays(28, 19),
      ticketPrice: 60,
      seatsAvailable: 80,
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Indie Acoustic Night',
      venue: 'Skyline Rooftop Lounge',
      category: 'concert',
      dateTime: futureDays(35, 21),
      ticketPrice: 40,
      seatsAvailable: 0,
    },
  ];

  const existingEventsCount = await prisma.event.count();
  if (existingEventsCount === 0) {
    for (const event of sampleEvents) {
      await prisma.event.upsert({
        where: { eventCode: event.eventCode },
        update: {},
        create: event,
      });
    }
  }

  console.log('Seed completed: Admin (admin@etbs.com / Admin@123), Demo User (user@etbs.com / User@123), and sample events ready.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
