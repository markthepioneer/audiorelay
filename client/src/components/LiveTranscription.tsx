import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic } from "lucide-react";
import { useEffect, useRef } from "react";

interface LiveTranscriptionProps {
  transcript: string;
  isRecording: boolean;
  shouldFlash?: boolean;
}

export function LiveTranscription({ transcript, isRecording, shouldFlash }: LiveTranscriptionProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [transcript]);

  return (
    <Card 
      className={`${shouldFlash ? 'animate-flash-success' : ''}`}
      data-testid="card-live-transcription"
    >
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-medium">Live Transcription</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          ref={contentRef}
          className="min-h-[200px] max-h-[400px] overflow-y-auto rounded-md bg-muted/30 p-6"
          data-testid="text-transcript-content"
        >
          {transcript ? (
            <p className="text-base leading-relaxed whitespace-pre-wrap break-words">
              {transcript}
            </p>
          ) : (
            <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
              <Mic className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-sm text-center">
                {isRecording 
                  ? "Listening..." 
                  : "Start recording to see live transcription"}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
