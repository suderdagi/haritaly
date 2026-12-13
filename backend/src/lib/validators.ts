import { z } from 'zod';
import { USERNAME_PATTERN } from './usernames';
import { isTimeZone } from './time-zones';

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();

// Auth
export const RegisterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  firstName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().max(50).optional(),
});

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// A profile photo is uploaded to /api/users/profile/photo. A profilePicture link sent here is dropped,
// like every field not listed.
export const UpdateProfileSchema = z.object({
  // Typed with or without the @, in any case: "@Sude.E" is saved as "sude.e"
  username: z
    .string()
    .trim()
    .transform((name) => name.replace(/^@/, '').toLowerCase())
    .pipe(z.string().regex(USERNAME_PATTERN, 'Usernames are 3–20 letters, numbers, dots or underscores'))
    .optional(),
  firstName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().max(50).optional(),
  bio: z.string().trim().max(300).optional(),
  // Public: anyone can follow without asking
  isPublic: z.boolean().optional(),
});

// Places
export const PLACE_CATEGORIES = [
  'Restaurant',
  'Cafe',
  'Bar',
  'Park',
  'Museum',
  'Shop',
  'Hotel',
  'Attraction',
  'Other',
] as const;

export const CreatePlaceSchema = z.object({
  name: z.string().trim().min(1, 'Place name is required').max(100),
  description: optionalText(500),
  category: z.enum(PLACE_CATEGORIES).optional().nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: optionalText(200),
  city: optionalText(80),
  // Places have no ratings: Haritaly only holds places people love. A rating sent by an older client is dropped.
  notes: optionalText(1000),
  favoriteFood: optionalText(100),
  favoriteDrink: optionalText(100),
  isPrivate: z.boolean().optional(),
});

export const UpdatePlaceSchema = CreatePlaceSchema.partial();

export const NearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(100).max(50_000).default(5000),
  category: z.enum(PLACE_CATEGORIES).optional(),
});

// Feed
const MAX_INT = 2_147_483_647;

export const FeedQuerySchema = z.object({
  // "1764770400000.42": when the last place of the previous page was saved, in milliseconds, and its ID
  cursor: z
    .string()
    .regex(/^\d{1,15}\.\d{1,10}$/, 'Invalid cursor')
    .transform((value) => {
      const [time, id] = value.split('.').map(Number);
      return { createdAt: new Date(time), id };
    })
    .refine((cursor) => cursor.id <= MAX_INT, 'Invalid cursor')
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// Shared city maps
export const ShareMapSchema = z.object({
  city: z.string().trim().min(1, 'City is required').max(80),
  // The sharer's language: the page and its link preview are written in it
  language: z.enum(['tr', 'en']).default('en'),
});

// Year in review
export const RecapQuerySchema = z.object({
  year: z.coerce.number({ error: 'Invalid year' }).int('Invalid year').min(2000, 'Invalid year').max(2100, 'Invalid year'),
  // The phone's time zone, so the year starts at the user's own midnight
  timeZone: z.string().max(64).refine(isTimeZone, 'Unknown time zone').default('UTC'),
});

// Account
export const DeleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

// Reports
export const REPORT_REASONS = ['INAPPROPRIATE', 'SPAM', 'OTHER'] as const;

export const ReportPlaceSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: optionalText(500),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
export type CreatePlaceInput = z.infer<typeof CreatePlaceSchema>;
export type UpdatePlaceInput = z.infer<typeof UpdatePlaceSchema>;
export type ReportPlaceInput = z.infer<typeof ReportPlaceSchema>;
