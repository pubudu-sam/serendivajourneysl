import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every field here maps to a field in the CMS (public/admin/config.yml). See SRS section 10.1.

// The CMS saves an empty number field as null, so accept null and treat it as "not set".
const optionalNumber = () => z.number().nullish().transform((v) => v ?? undefined);

const tours = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tours' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      destination: z.enum(['udawalawe', 'ella', 'down-south']),
      durationDays: z.number().int().positive(),
      priceFrom: optionalNumber(),
      peakPrice: optionalNumber(),
      summary: z.string(),
      highlights: z.array(z.string()).min(1),
      itinerary: z.array(z.object({ day: z.number().int().positive(), title: z.string(), description: z.string() })).default([]),
      inclusions: z.array(z.string()).default([]),
      exclusions: z.array(z.string()).default([]),
      cover: image(),
      gallery: z.array(image()).default([]),
      featured: z.boolean().default(false),
      order: z.number().default(0),
      published: z.boolean().default(true),
    }),
});

const destinations = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/destinations' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      tagline: z.string(),
      bestTime: z.string(),
      thingsToSee: z.array(z.object({ name: z.string(), text: z.string() })).default([]),
      cover: image(),
      order: z.number().default(0),
    }),
});

const vehicles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/vehicles' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      type: z.string(),
      seats: z.string(),
      maxPassengers: z.number().int().positive(),
      luggage: z.string().optional(),
      features: z.array(z.string()).default([]),
      suitableFor: z.string().optional(),
      priceTransfer: optionalNumber(),
      priceDay: optionalNumber(),
      photo: image(),
      gallery: z.array(image()).default([]),
      order: z.number().default(0),
      published: z.boolean().default(true),
    }),
});

const reviews = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/reviews' }),
  schema: z.object({
    name: z.string(),
    country: z.string(),
    rating: z.number().int().min(1).max(5),
    tour: z.string().optional(),
    date: z.coerce.date().optional(),
    approved: z.boolean().default(false),
  }),
});

export const collections = { tours, destinations, vehicles, reviews };
