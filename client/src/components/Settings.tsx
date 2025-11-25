import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings as SettingsIcon, AlertCircle, CheckCircle2, Bell, Webhook } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  webhookUrl: string;
  onWebhookUrlChange: (url: string) => void;
  defaultWebhookUrl?: string;
  webhookEnabled: boolean;
  onWebhookEnabledChange: (enabled: boolean) => void;
  smsEnabled: boolean;
  onSmsEnabledChange: (enabled: boolean) => void;
  phoneNumber: string;
  onPhoneNumberChange: (phone: string) => void;
}

export function Settings({ 
  open, 
  onOpenChange, 
  webhookUrl, 
  onWebhookUrlChange, 
  defaultWebhookUrl,
  webhookEnabled,
  onWebhookEnabledChange,
  smsEnabled,
  onSmsEnabledChange,
  phoneNumber,
  onPhoneNumberChange,
}: SettingsProps) {
  const [tempUrl, setTempUrl] = useState(webhookUrl);
  const [tempWebhookEnabled, setTempWebhookEnabled] = useState(webhookEnabled);
  const [tempSmsEnabled, setTempSmsEnabled] = useState(smsEnabled);
  const [tempPhoneNumber, setTempPhoneNumber] = useState(phoneNumber);
  const [isValidating, setIsValidating] = useState(false);
  const [validationStatus, setValidationStatus] = useState<"idle" | "valid" | "invalid">("idle");
  const { toast } = useToast();

  useEffect(() => {
    setTempUrl(webhookUrl);
    setTempWebhookEnabled(webhookEnabled);
    setTempSmsEnabled(smsEnabled);
    setTempPhoneNumber(phoneNumber);
    setValidationStatus("idle");
  }, [webhookUrl, webhookEnabled, smsEnabled, phoneNumber, open]);

  const validateWebhook = async () => {
    if (!tempUrl.trim()) {
      toast({
        title: "Invalid URL",
        description: "Please enter a webhook URL",
        variant: "destructive",
      });
      return;
    }

    try {
      new URL(tempUrl);
    } catch {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid URL",
        variant: "destructive",
      });
      setValidationStatus("invalid");
      return;
    }

    setIsValidating(true);
    setValidationStatus("idle");

    try {
      // Test the webhook endpoint
      const response = await fetch("/api/webhook/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: "Test message from Listening Agent",
          timestamp: Date.now(),
          webhookUrl: tempUrl,
        }),
      });

      if (response.ok) {
        setValidationStatus("valid");
        toast({
          title: "Webhook Valid",
          description: "Successfully connected to the webhook endpoint",
        });
      } else {
        const data = await response.json();
        setValidationStatus("invalid");
        toast({
          title: "Webhook Test Failed",
          description: data.error || "Could not connect to the webhook",
          variant: "destructive",
        });
      }
    } catch (error) {
      setValidationStatus("invalid");
      toast({
        title: "Connection Error",
        description: "Failed to test the webhook connection",
        variant: "destructive",
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = () => {
    if (tempWebhookEnabled && !tempUrl.trim()) {
      toast({
        title: "Invalid URL",
        description: "Please enter a webhook URL",
        variant: "destructive",
      });
      return;
    }

    if (tempSmsEnabled && !tempPhoneNumber.trim()) {
      toast({
        title: "Phone Number Required",
        description: "Please enter a phone number for SMS notifications",
        variant: "destructive",
      });
      return;
    }

    try {
      if (tempWebhookEnabled && tempUrl.trim()) {
        new URL(tempUrl);
      }
      onWebhookUrlChange(tempUrl);
      onWebhookEnabledChange(tempWebhookEnabled);
      onSmsEnabledChange(tempSmsEnabled);
      onPhoneNumberChange(tempPhoneNumber);
      onOpenChange(false);
      toast({
        title: "Settings Saved",
        description: tempWebhookEnabled 
          ? "Your preferences have been updated" 
          : "Webhook disabled - sentences will not be sent",
      });
    } catch {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid URL",
        variant: "destructive",
      });
    }
  };

  const handleCancel = () => {
    setTempUrl(webhookUrl);
    setTempWebhookEnabled(webhookEnabled);
    setTempSmsEnabled(smsEnabled);
    setTempPhoneNumber(phoneNumber);
    setValidationStatus("idle");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="modal-settings" className="sm:max-w-[525px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <SettingsIcon className="h-5 w-5 text-primary" />
            <DialogTitle>Settings</DialogTitle>
          </div>
          <DialogDescription>
            Configure your webhook endpoint for receiving transcribed sentences.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Webhook className="h-4 w-4 text-primary" />
              <Label className="text-base font-medium">Webhook Integration</Label>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="webhook-enabled">Enable Webhook</Label>
                <p className="text-xs text-muted-foreground">
                  Send transcribed sentences to external endpoint
                </p>
              </div>
              <Switch
                id="webhook-enabled"
                data-testid="switch-webhook-enabled"
                checked={tempWebhookEnabled}
                onCheckedChange={setTempWebhookEnabled}
              />
            </div>

            {tempWebhookEnabled && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="webhook-url">Webhook URL</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="webhook-url"
                        data-testid="input-webhook-url"
                        type="url"
                        placeholder="https://example.com/webhook"
                        value={tempUrl}
                        onChange={(e) => {
                          setTempUrl(e.target.value);
                          setValidationStatus("idle");
                        }}
                        className={
                          validationStatus === "valid" 
                            ? "pr-10 border-green-500 focus-visible:ring-green-500" 
                            : validationStatus === "invalid"
                            ? "pr-10 border-destructive focus-visible:ring-destructive"
                            : "pr-10"
                        }
                      />
                      {validationStatus === "valid" && (
                        <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
                      )}
                      {validationStatus === "invalid" && (
                        <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-destructive" />
                      )}
                    </div>
                    <Button
                      data-testid="button-test-webhook"
                      variant="outline"
                      onClick={validateWebhook}
                      disabled={isValidating || !tempUrl.trim()}
                    >
                      {isValidating ? "Testing..." : "Test"}
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      data-testid="button-use-test-webhook"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const testUrl = `${window.location.origin}/api/test-webhook`;
                        setTempUrl(testUrl);
                        setValidationStatus("idle");
                      }}
                      className="text-xs"
                    >
                      Use Test Webhook
                    </Button>
                    {defaultWebhookUrl && (
                      <Button
                        data-testid="button-reset-default"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setTempUrl(defaultWebhookUrl);
                          setValidationStatus("idle");
                          toast({
                            title: "Reset to Default",
                            description: "Webhook URL reset to default n8n endpoint",
                          });
                        }}
                        className="text-xs"
                      >
                        Reset to Default
                      </Button>
                    )}
                    <span className="text-xs text-muted-foreground">
                      Quick actions for webhook URL
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {tempWebhookEnabled && (
            <div className="rounded-lg bg-muted/50 p-3 space-y-2">
              <div className="text-sm font-medium">Webhook Format</div>
              <div className="text-xs font-mono bg-background/50 p-2 rounded">
                {`{
  "text": "Transcribed sentence",
  "timestamp": 1234567890
}`}
              </div>
              <p className="text-xs text-muted-foreground">
                Each complete sentence will be sent as a POST request with this JSON payload.
              </p>
            </div>
          )}
          
          {!tempWebhookEnabled && (
            <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-3">
              <p className="text-sm text-yellow-600 dark:text-yellow-400">
                Webhook is disabled. Transcribed sentences will not be sent to any external endpoint.
              </p>
            </div>
          )}

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-3">
              <Bell className="h-4 w-4 text-primary" />
              <Label className="text-base font-medium">SMS Notifications</Label>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="sms-enabled">Enable SMS Alerts</Label>
                <p className="text-xs text-muted-foreground">
                  Receive critical coaching nudges via text message
                </p>
              </div>
              <Switch
                id="sms-enabled"
                data-testid="switch-sms-enabled"
                checked={tempSmsEnabled}
                onCheckedChange={setTempSmsEnabled}
              />
            </div>

            {tempSmsEnabled && (
              <div className="space-y-2">
                <Label htmlFor="phone-number">Phone Number</Label>
                <Input
                  id="phone-number"
                  data-testid="input-phone-number"
                  type="tel"
                  placeholder="+15551234567"
                  value={tempPhoneNumber}
                  onChange={(e) => setTempPhoneNumber(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Enter your phone number in E.164 format (e.g., +1 for US, +44 for UK)
                </p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            data-testid="button-cancel-settings"
            variant="outline"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            data-testid="button-save-settings"
            onClick={handleSave}
            disabled={!tempUrl.trim()}
          >
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}