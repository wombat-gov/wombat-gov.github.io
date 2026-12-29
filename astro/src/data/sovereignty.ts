import { z } from 'astro/zod';
import sovEnRaw from './sovereignty.json';
import sovDeRaw from './sovereignty-de.json';

export const SovereigntySchema = z.object({
  title: z.string(),
  kicker: z.string(),
  summary: z.string(),
  intro: z.string(),
  principles: z.array(z.object({ title: z.string(), text: z.string() })),
  signals: z.array(z.string()),
  pillars: z.array(z.object({ slug: z.string(), why: z.string() })),
  steps: z.array(z.string()),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
  cta: z.object({
    title: z.string(),
    text: z.string(),
    primary_label: z.string(),
    primary_url: z.string(),
    secondary_label: z.string(),
    secondary_url: z.string(),
  }),
});

export type SovereigntyData = z.infer<typeof SovereigntySchema>;

export const sovereigntyData: Record<'en' | 'de', SovereigntyData> = {
  en: SovereigntySchema.parse(sovEnRaw),
  de: SovereigntySchema.parse(sovDeRaw),
};
