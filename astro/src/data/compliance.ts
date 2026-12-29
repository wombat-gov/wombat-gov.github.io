import { z } from 'astro/zod';
import complianceEnRaw from './compliance.json';
import complianceDeRaw from './compliance-de.json';

const RegulationCtaSchema = z.object({
  title: z.string(),
  text: z.string(),
  primary_label: z.string(),
  primary_url: z.string(),
  secondary_label: z.string(),
  secondary_url: z.string(),
});

export const RegulationSchema = z.object({
  title: z.string(),
  kicker: z.string(),
  status: z.string(),
  official_label: z.string(),
  official_url: z.string(),
  last_reviewed: z.string().optional(),
  summary: z.string(),
  intro: z.string(),
  obligations: z.array(z.object({ title: z.string(), text: z.string() })),
  pillars: z.array(z.object({ slug: z.string(), why: z.string() })),
  control_themes: z.array(z.string()),
  frameworks: z.array(z.string()),
  steps: z.array(z.string()),
  cta: RegulationCtaSchema,
});

export const ComplianceSchema = z.object({
  intro: z.string(),
  disclaimer: z.string(),
  regulations: z.record(z.string(), RegulationSchema),
});

export type Regulation = z.infer<typeof RegulationSchema>;
export type ComplianceData = z.infer<typeof ComplianceSchema>;

export const complianceData: Record<'en' | 'de', ComplianceData> = {
  en: ComplianceSchema.parse(complianceEnRaw),
  de: ComplianceSchema.parse(complianceDeRaw),
};
