import prisma from '../config/prisma';

export class BookingRepository {
  async findByUserId(userId: number) {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }
}
