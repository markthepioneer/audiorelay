import { z } from "zod";

// Transcript sentence schema
export const transcriptSentenceSchema = z.object({
  id: z.string(),
  text: z.string(),
  timestamp: z.number(),
  status: z.enum(["pending", "sent", "failed"]),
  error: z.string().optional(),
});

export type TranscriptSentence = z.infer<typeof transcriptSentenceSchema>;

// Webhook request schema
export const webhookRequestSchema = z.object({
  text: z.string(),
  timestamp: z.number(),
});

export type WebhookRequest = z.infer<typeof webhookRequestSchema>;

// Webhook response schema
export const webhookResponseSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});

export type WebhookResponse = z.infer<typeof webhookResponseSchema>;
