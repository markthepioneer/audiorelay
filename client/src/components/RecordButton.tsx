import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RecordButtonProps {
  isRecording: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export function RecordButton({ isRecording, onToggle, disabled }: RecordButtonProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        {isRecording && (
          <>
            <div className="absolute inset-0 rounded-full bg-destructive animate-pulse-ring" />
            <div 
              className="absolute inset-0 rounded-full bg-destructive animate-pulse-ring" 
              style={{ animationDelay: '0.5s' }}
            />
          </>
        )}
        <Button
          data-testid={isRecording ? "button-stop-recording" : "button-start-recording"}
          onClick={onToggle}
          disabled={disabled}
          size="icon"
          variant={isRecording ? "destructive" : "outline"}
          className={`
            h-20 w-20 md:h-24 md:w-24 rounded-full relative z-10 
            transition-transform duration-200
            ${!disabled && !isRecording ? 'hover:scale-105' : ''}
          `}
          aria-label={isRecording ? "Stop Recording" : "Start Recording"}
        >
          {isRecording ? (
            <Square className="h-8 w-8 md:h-10 md:w-10 fill-current" />
          ) : (
            <Mic className="h-8 w-8 md:h-10 md:w-10" />
          )}
        </Button>
      </div>
      
      <div className="text-center">
        <p 
          data-testid="text-recording-status"
          className="text-sm font-medium uppercase tracking-wide"
        >
          {disabled 
            ? "Initializing..." 
            : isRecording 
            ? "Recording..." 
            : "Ready to Listen"}
        </p>
      </div>
    </div>
  );
}
