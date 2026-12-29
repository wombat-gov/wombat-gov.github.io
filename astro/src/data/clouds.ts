import { z } from 'astro/zod';
import cloudsRaw from './clouds.json';
import regionsRaw from './cloud-regions.json';
import quickstartsRaw from './provider-quickstarts.json';
import breakdownsRaw from './provider-control-breakdown.json';
import pillarsRaw from './pillars.json';

const CloudPillarSchema = z.object({
  slug: z.string(),
  why: z.string(),
  why_de: z.string().optional(),
});

const CloudLinkSchema = z.object({
  label: z.string(),
  url: z.string(),
});

const CloudCtaSchema = z.object({
  title: z.string(),
  text: z.string(),
  primary_label: z.string(),
  primary_url: z.string(),
  secondary_label: z.string(),
  secondary_url: z.string(),
});

export const CloudSchema = z.object({
  name: z.string(),
  coverage: z.enum(['framework', 'dashboard', 'region']),
  control_count: z.number(),
  kicker: z.string(),
  summary: z.string(),
  intro: z.string(),
  notes: z.array(z.string()),
  pillars: z.array(CloudPillarSchema),
  links: z.array(CloudLinkSchema),
  cta: CloudCtaSchema,
  coverage_note: z.string().optional(),
  provider_key: z.string().optional(),
});

export type Cloud = z.infer<typeof CloudSchema>;

export const CloudDataSchema = z.object({
  provider_data_contact: z.string(),
  region_data_updated: z.string(),
  clouds: z.record(z.string(), CloudSchema),
});

export const RegionSchema = z.object({
  region_count: z.number(),
  locations: z.array(z.string()),
});

export const QuickstartSchema = z.object({
  title: z.string(),
  intro: z.string(),
  provider_block: z.string(),
  check_command: z.string(),
  note: z.string(),
});

export const BreakdownSchema = z.object({
  total: z.number(),
  max: z.number(),
  pillars: z.record(z.string(), z.number()),
});

export const PillarSchema = z.object({
  slug: z.string(),
  label: z.string(),
  label_de: z.string().optional(),
  code: z.string(),
  url: z.string(),
  summary: z.string(),
});

export const cloudData = CloudDataSchema.parse(cloudsRaw);
export const cloudRegions = z.record(z.string(), RegionSchema).parse(regionsRaw);
export const providerQuickstarts = z.record(z.string(), QuickstartSchema).parse(quickstartsRaw);
export const providerBreakdowns = z.record(z.string(), BreakdownSchema).parse(breakdownsRaw);
export const pillarList = z.array(PillarSchema).parse(pillarsRaw);
export const pillarBySlug = new Map(pillarList.map((pillar) => [pillar.slug, pillar]));

export type CloudRegion = z.infer<typeof RegionSchema>;
export type Quickstart = z.infer<typeof QuickstartSchema>;
export type Breakdown = z.infer<typeof BreakdownSchema>;
export type Pillar = z.infer<typeof PillarSchema>;
