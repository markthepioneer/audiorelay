import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

if (!accountSid || !authToken || !twilioPhoneNumber) {
  console.warn("[Twilio] Missing credentials. SMS notifications will not work.");
}

const client = accountSid && authToken ? twilio(accountSid, authToken) : null;

export interface SendSmsOptions {
  to: string;
  message: string;
}

export async function sendSms({ to, message }: SendSmsOptions): Promise<boolean> {
  if (!client || !twilioPhoneNumber) {
    console.error("[Twilio] Client not initialized. Cannot send SMS.");
    return false;
  }

  try {
    const result = await client.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: to,
    });

    console.log(`[Twilio] SMS sent successfully. SID: ${result.sid}`);
    return true;
  } catch (error) {
    console.error("[Twilio] Failed to send SMS:", error);
    return false;
  }
}

export function formatCoachingNudge(category: string, message: string, priority: string): string {
  const prefix = priority === "critical" ? "[CRITICAL]" : priority === "important" ? "[IMPORTANT]" : "[SUGGESTION]";
  return `${prefix} ${category}: ${message}`;
}
