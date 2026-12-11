import { PrismaClient } from '@prisma/client';

// Create one shared PrismaClient instance for the whole app
// so PostgreSQL does not run out of database connections.
const prisma = new PrismaClient();

export default prisma;
