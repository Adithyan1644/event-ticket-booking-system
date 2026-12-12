import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required').toLowerCase(),
  dateTime: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid dateTime is required',
  }),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.coerce
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update' }
);

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}
