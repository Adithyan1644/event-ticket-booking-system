import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';

export class EventRepository {
  async findById(id: number) {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string) {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date) {
    return prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  }

  async search(where: Prisma.EventWhereInput) {
    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async create(data: Prisma.EventCreateInput) {
    return prisma.event.create({ data });
  }

  async update(id: number, data: Prisma.EventUpdateInput) {
    return prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: number) {
    return prisma.event.delete({ where: { id } });
  }
}
