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

// Nudge priority levels
export const nudgePrioritySchema = z.enum(["critical", "important", "suggestion"]);
export type NudgePriority = z.infer<typeof nudgePrioritySchema>;

// Coaching nudge schema
export const nudgeSchema = z.object({
  id: z.string(),
  priority: nudgePrioritySchema,
  category: z.string(), // e.g., "BANT", "Talk Time", "Objection", "Competitor"
  message: z.string(),
  timestamp: z.number(),
  dismissed: z.boolean().default(false),
  autoExpireAt: z.number().optional(), // Auto-dismiss after X seconds
});

export type Nudge = z.infer<typeof nudgeSchema>;

// BANT tracking schema
export const bantSchema = z.object({
  budget: z.boolean().default(false),
  authority: z.boolean().default(false),
  need: z.boolean().default(false),
  timeline: z.boolean().default(false),
});

export type BANT = z.infer<typeof bantSchema>;

// Call stage enum
export const callStageSchema = z.enum([
  "intro",      // First 90 seconds
  "discovery",  // Problem exploration
  "demo",       // Solution presentation
  "close",      // Closing/next steps
]);

export type CallStage = z.infer<typeof callStageSchema>;

// Conversation state schema
export const conversationStateSchema = z.object({
  callStage: callStageSchema.default("intro"),
  bant: bantSchema.default({
    budget: false,
    authority: false,
    need: false,
    timeline: false,
  }),
  agendaSet: z.boolean().default(false),
  competitorsMentioned: z.array(z.string()).default([]),
  personalCues: z.array(z.string()).default([]), // e.g., "skiing", "kids"
  objections: z.array(z.string()).default([]),
  repWordCount: z.number().default(0),
  prospectWordCount: z.number().default(0),
  startTime: z.number(),
  topicsCovered: z.array(z.string()).default([]),
});

export type ConversationState = z.infer<typeof conversationStateSchema>;

// AI Analysis request schema
export const aiAnalysisRequestSchema = z.object({
  sentence: z.string(),
  conversationState: conversationStateSchema,
  elapsedTime: z.number(), // seconds since call started
  smsEnabled: z.boolean().optional(),
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/).optional(), // E.164 format validation
}).refine(
  (data) => {
    // If SMS is enabled, phone number must be provided and valid
    if (data.smsEnabled === true) {
      return data.phoneNumber !== undefined && data.phoneNumber.length > 0;
    }
    return true;
  },
  {
    message: "Phone number is required when SMS notifications are enabled",
    path: ["phoneNumber"],
  }
);

export type AIAnalysisRequest = z.infer<typeof aiAnalysisRequestSchema>;

// AI Analysis response schema
export const aiAnalysisResponseSchema = z.object({
  nudges: z.array(nudgeSchema),
  updatedState: conversationStateSchema,
  smsDeliveryStatus: z.object({
    attempted: z.boolean(),
    success: z.boolean(),
    error: z.string().optional(),
  }).optional(),
});

export type AIAnalysisResponse = z.infer<typeof aiAnalysisResponseSchema>;

// User preferences schema
export const userPreferencesSchema = z.object({
  smsNotificationsEnabled: z.boolean().default(false),
  phoneNumber: z.string().optional(), // E.164 format: +15551234567
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;
