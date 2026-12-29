import { z } from 'astro/zod';
import personasEnRaw from './personas.json';
import personasDeRaw from './personas-de.json';

const PersonaCtaSchema = z.object({
  title: z.string(),
  text: z.string(),
  primary_label: z.string(),
  primary_url: z.string(),
  secondary_label: z.string(),
  secondary_url: z.string(),
});

export const PersonaSchema = z.object({
  title: z.string(),
  kicker: z.string(),
  summary: z.string(),
  intro: z.string(),
  pains: z.array(z.string()),
  outcomes: z.array(z.string()),
  pillars: z.array(z.object({ slug: z.string(), why: z.string() })),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
  cta: PersonaCtaSchema,
});

export const PersonasSchema = z.object({
  personas: z.record(z.string(), PersonaSchema),
});

export type Persona = z.infer<typeof PersonaSchema>;

export const personaData: Record<'en' | 'de', Record<string, Persona>> = {
  en: PersonasSchema.parse(personasEnRaw).personas,
  de: PersonasSchema.parse(personasDeRaw).personas,
};
