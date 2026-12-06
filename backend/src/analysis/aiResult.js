import { z } from 'zod';
import { THREAT_TYPES } from '../constants.js';
import { truncate } from '../utils/plainText.js';

/** Trims model text and caps its length instead of rejecting long answers. */
const text = (maxLength) =>
  z
    .string()
    .trim()
    .min(1)
    .transform((value) => truncate(value, maxLength));

const aiAnalysisSchema = z.object({
  riskScore: z.coerce.number().transform((value) => Math.min(100, Math.max(0, Math.round(value)))),
  threatType: z.enum(THREAT_TYPES).catch('none'),
  summary: text(400),
  redFlags: z
    .array(z.object({ title: text(120), evidence: text(160), explanation: text(300) }))
    .max(6)
    .catch([]),
  prevention: z.array(text(240)).max(5).catch([]),
  empowerTip: text(240),
});

/**
 * Validates the model's JSON before anything reaches the user. The model is
 * treated like any other external input.
 *
 * @param {unknown} raw
 * @returns {z.infer<typeof aiAnalysisSchema> | null} null when the shape is unusable
 */
export function parseAiAnalysis(raw) {
  const result = aiAnalysisSchema.safeParse(raw);
  return result.success ? result.data : null;
}
