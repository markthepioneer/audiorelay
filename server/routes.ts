import type { Express } from "express";
import { createServer, type Server } from "http";
import { webhookRequestSchema, aiAnalysisRequestSchema } from "@shared/schema";
import { analyzeSentence } from "./lib/salesCoach";
import { sendSms, formatCoachingNudge } from "./lib/twilio";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // AI analysis endpoint for generating real-time coaching nudges
  app.post("/api/analyze", async (req, res) => {
    try {
      const body = aiAnalysisRequestSchema.parse(req.body);
      
      console.log(`[AI Analysis] Analyzing sentence at ${body.elapsedTime}s into call`);
      
      const result = await analyzeSentence(
        body.sentence,
        body.conversationState,
        body.elapsedTime
      );
      
      console.log(`[AI Analysis] Generated ${result.nudges.length} nudges`);
      
      // Send SMS for critical nudges if enabled
      let smsDeliveryStatus: { attempted: boolean; success: boolean; error?: string } | undefined = undefined;
      if (body.smsEnabled && body.phoneNumber) {
        const criticalNudges = result.nudges.filter(n => n.priority === "critical");
        if (criticalNudges.length > 0) {
          console.log(`[SMS] Sending ${criticalNudges.length} critical nudges to ${body.phoneNumber}`);
          
          smsDeliveryStatus = {
            attempted: true,
            success: true,
          };
          
          for (const nudge of criticalNudges) {
            const message = formatCoachingNudge(nudge.category, nudge.message, nudge.priority);
            const success = await sendSms({
              to: body.phoneNumber,
              message: message,
            });
            
            if (!success) {
              smsDeliveryStatus.success = false;
              smsDeliveryStatus.error = "Failed to send SMS. Please check your phone number and Twilio credentials.";
              console.error(`[SMS] Failed to send nudge to ${body.phoneNumber}`);
              break; // Stop sending if one fails
            }
          }
        }
      }
      
      res.json({
        ...result,
        smsDeliveryStatus,
      });
    } catch (error: any) {
      console.error("[AI Analysis] Error:", error.message);
      res.status(500).json({
        nudges: [],
        updatedState: req.body.conversationState,
      });
    }
  });

  // Test SMS endpoint
  app.post("/api/test-sms", async (req, res) => {
    try {
      const { phoneNumber } = req.body;
      
      if (!phoneNumber) {
        return res.status(400).json({
          success: false,
          error: "Phone number is required"
        });
      }
      
      console.log(`[Test SMS] Sending test message to ${phoneNumber}`);
      
      const testMessage = "[TEST] Sales Coaching Agent - This is a test message. If you receive this, SMS notifications are working correctly!";
      
      const success = await sendSms({
        to: phoneNumber,
        message: testMessage,
      });
      
      if (success) {
        res.json({
          success: true,
          message: `Test SMS sent to ${phoneNumber}`
        });
      } else {
        res.status(500).json({
          success: false,
          error: "Failed to send test SMS. Check server logs for details."
        });
      }
    } catch (error: any) {
      console.error("[Test SMS] Error:", error.message);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to send test SMS"
      });
    }
  });

  // Test webhook endpoint for local testing
  app.post("/api/test-webhook", async (req, res) => {
    console.log("[Test Webhook] Received:", {
      text: req.body.text,
      timestamp: new Date(req.body.timestamp).toISOString()
    });
    
    res.json({
      success: true,
      message: "Test webhook received successfully",
      received: {
        text: req.body.text,
        timestamp: req.body.timestamp
      }
    });
  });

  app.post("/api/webhook/send", async (req, res) => {
    try {
      const requestSchema = webhookRequestSchema.extend({
        webhookUrl: z.string().url(),
      });

      const body = requestSchema.parse(req.body);

      console.log(`[Webhook] Sending to: ${body.webhookUrl}`);
      console.log(`[Webhook] Payload:`, { text: body.text, timestamp: body.timestamp });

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

      console.log(`[Webhook] Response status: ${response.status}`);
      console.log(`[Webhook] Response headers:`, Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const responseText = await response.text();
        console.error(`[Webhook] Error response body:`, responseText);

        if (response.status === 404) {
          throw new Error(`Webhook endpoint not found (404). Please check that the webhook URL is correct and the n8n workflow is active. URL: ${body.webhookUrl}`);
        }
        throw new Error(`Webhook request failed with status ${response.status}: ${responseText}`);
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
