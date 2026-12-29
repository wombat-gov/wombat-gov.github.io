import { z } from 'astro/zod';
import trustEnRaw from './trust.json';
import trustDeRaw from './trust-de.json';

const LinkSchema = z.object({ label: z.string(), url: z.string() });

export const TrustSchema = z.object({
  last_reviewed: z.string(),
  intro: z.string(),
  disclaimer: z.string(),
  sections: z.array(
    z.object({
      title: z.string(),
      summary: z.string(),
      facts: z.array(z.string()).optional(),
      links: z.array(LinkSchema).optional(),
    })
  ),
  verification: z.object({
    title: z.string(),
    text: z.string(),
    checklist: z.array(z.string()),
  }),
  cta: z.object({
    title: z.string(),
    text: z.string(),
    primary_label: z.string(),
    primary_url: z.string(),
    secondary_label: z.string(),
    secondary_url: z.string(),
  }),
});

export type TrustData = z.infer<typeof TrustSchema>;

export const trustData: Record<'en' | 'de', TrustData> = {
  en: TrustSchema.parse(trustEnRaw),
  de: TrustSchema.parse(trustDeRaw),
};
