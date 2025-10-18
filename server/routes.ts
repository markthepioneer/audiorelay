import type { Express } from "express";
import { createServer, type Server } from "http";
import { webhookRequestSchema } from "@shared/schema";

import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/webhook/send", async (req, res) => {
    try {
      const requestSchema = webhookRequestSchema.extend({
        webhookUrl: z.string().url(),
      });
      
      const body = requestSchema.parse(req.body);

      const response = await fetch(body.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: body.text,
          timestamp: body.timestamp,
        }),
      });

      if (!response.ok) {
        throw new Error(`Webhook request failed with status ${response.status}`);
      }

      const responseData = await response.text();
      console.log(`[Webhook] Successfully sent to ${body.webhookUrl}:`, body.text);

      res.json({
        success: true,
        data: responseData,
      });
    } catch (error: any) {
      console.error("[Webhook] Error:", error.message);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to send webhook",
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
