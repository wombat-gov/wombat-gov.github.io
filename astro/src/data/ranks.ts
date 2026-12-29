import { z } from 'astro/zod';
import ranksRaw from './ranks.json';
import contributorsRaw from './contributor-ranks.json';

export const TierSchema = z.object({
  id: z.string(),
  label: z.string(),
  min_points: z.number(),
  color: z.string(),
  badge_label: z.string(),
  blurb: z.string(),
});

export const SignalSchema = z.object({
  label: z.string(),
  weight: z.number(),
  cap: z.number(),
  source: z.string(),
  description: z.string(),
});

export const RanksSchema = z.object({
  schema: z.number().optional(),
  repo: z.string().optional(),
  tiers: z.array(TierSchema),
  signals: z.record(z.string(), SignalSchema),
  privacy: z.object({
    publish: z.array(z.string()).optional(),
    exclude_bots: z.boolean().optional(),
    opt_out: z.array(z.string()).optional(),
    no_badge: z.array(z.string()).optional(),
    summary: z.string().optional(),
  }),
});

export const ContributorRankSchema = z.object({
  login: z.string(),
  points: z.number(),
  rank: z.string(),
  rank_label: z.string(),
  rank_color: z.string(),
  badge_label: z.string(),
  next_rank: z.string().optional(),
  next_rank_label: z.string().optional(),
  next_rank_color: z.string().optional(),
  points_to_next: z.number().optional(),
  progress: z.number(),
  badge: z.string().optional(),
});

export const ContributorRanksSchema = z.object({
  contributors: z.array(ContributorRankSchema),
});

export const ranksData = RanksSchema.parse(ranksRaw);
export const contributorRanks = ContributorRanksSchema.parse(contributorsRaw);

export type Tier = z.infer<typeof TierSchema>;
export type Signal = z.infer<typeof SignalSchema>;
export type ContributorRank = z.infer<typeof ContributorRankSchema>;
