import { z } from 'zod';

export const ArtistReportSchema = z.object({
  summary: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  opportunities: z.array(z.string()),
  recommendations: z.array(z.string()),
  data_gaps: z.array(z.string()),
});

export const OfferRequestSchema = z.object({ subject: z.string(), body: z.string() });
export const ExplanationSchema = z.object({ explanation: z.string() });
export const ReplySchema = z.object({ body: z.string() });
export const SummariesSchema = z.object({ summaries: z.array(z.object({ id: z.string(), summary: z.string() })) });
