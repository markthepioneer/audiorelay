import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Mic, AlertCircle } from "lucide-react";

interface PermissionModalProps {
  open: boolean;
  onRetry: () => void;
  onCancel: () => void;
  error?: string;
}

export function PermissionModal({ open, onRetry, onCancel, error }: PermissionModalProps) {
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent data-testid="modal-microphone-permission">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            {error ? (
              <AlertCircle className="h-6 w-6 text-destructive" />
            ) : (
              <Mic className="h-6 w-6 text-primary" />
            )}
            <DialogTitle>
              {error ? "Microphone Access Denied" : "Microphone Access Required"}
            </DialogTitle>
          </div>
          <DialogDescription>
            {error ? 
              "This application needs access to your microphone to transcribe your speech. It looks like access was denied." :
              "This application uses your device's microphone to capture and transcribe your speech in real-time."
            }
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-4">
          {error ? (
            <>
              <div className="bg-muted/50 p-4 rounded-md space-y-2">
                <div className="font-medium text-foreground">Troubleshooting steps:</div>
                <ol className="list-decimal list-inside space-y-1 text-sm">
                  <li>Check your browser's address bar for a microphone icon</li>
                  <li>Click it and allow microphone access for this site</li>
                  <li>Refresh the page if needed</li>
                  <li>Ensure no other app is using your microphone</li>
                </ol>
              </div>
              <div className="text-sm text-muted-foreground">
                Error: {error}
              </div>
            </>
          ) : (
            <>
              <div className="bg-muted/50 p-4 rounded-md space-y-2">
                <div className="font-medium text-foreground">What happens next:</div>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Your browser will ask for microphone permission</li>
                  <li>Click "Allow" to enable speech recognition</li>
                  <li>Your audio is processed locally in your browser</li>
                  <li>Only complete sentences are sent to your webhook</li>
                </ul>
              </div>
              <div className="text-sm text-muted-foreground">
                We respect your privacy. Audio is not stored or recorded.
              </div>
            </>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button
            data-testid="button-cancel-permission"
            variant="outline"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            data-testid="button-retry-permission"
            onClick={onRetry}
          >
            {error ? "Retry" : "Request Access"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
