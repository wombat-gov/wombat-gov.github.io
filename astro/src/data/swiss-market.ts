import { z } from 'astro/zod';
import swissEnRaw from './swiss-market.json';
import swissDeRaw from './swiss-market-de.json';

const ItemSchema = z.object({ title: z.string(), text: z.string() });

export const SwissMarketSchema = z.object({
  last_reviewed: z.string(),
  next_release_version: z.string(),
  swiss_regulations: z.array(z.string()),
  intro: z.string(),
  disclaimer: z.string(),
  current_title: z.string(),
  current_lead: z.string(),
  current_items: z.array(ItemSchema),
  next_release_title: z.string(),
  next_release_lead: z.string(),
  next_release_items: z.array(ItemSchema),
  next_release_note: z.string(),
  regions_title: z.string(),
  regions_lead: z.string(),
  regions_providers: z.array(z.object({ name: z.string(), locations: z.string() })),
  cta: z.object({
    title: z.string(),
    text: z.string(),
    primary_label: z.string(),
    primary_url: z.string(),
    secondary_label: z.string(),
    secondary_url: z.string(),
  }),
});

export type SwissMarketData = z.infer<typeof SwissMarketSchema>;

export const swissMarketData: Record<'en' | 'de', SwissMarketData> = {
  en: SwissMarketSchema.parse(swissEnRaw),
  de: SwissMarketSchema.parse(swissDeRaw),
};
