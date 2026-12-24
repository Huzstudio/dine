import { z } from 'zod';
import {
  contactPhoneSchema,
  contactEmailSchema,
  mapUrlSchema,
  openingHoursSchema,
  closuresSchema,
} from './restaurant-settings.ts';
import { socialLinksSchema } from './social-links.ts';

export const businessInformationSchema = z.object({
  company_name: z.string().trim().min(1, 'Mağaza adını girin.').max(160),
  company_title: z.string().trim().max(160),
  working_hours: z.string().trim().max(160),
  company_description: z.string().max(2048),
  social_links: socialLinksSchema.default([]),
  logo_key: z.string().max(250).default(''),
  cover_key: z.string().max(250).default(''),
  contact_phone: contactPhoneSchema,
  contact_email: contactEmailSchema,
  map_url: mapUrlSchema,
  opening_hours: openingHoursSchema.default([]),
  special_closures: closuresSchema.default([]),
  company_address: z.string().trim().max(500),
});

export type BusinessInformation = z.infer<typeof businessInformationSchema>;
export type BusinessInformationState = { error?: string; success?: string; revision?: string };
