import { useState, useEffect, useCallback, useRef } from "react";
import { StatusBar } from "@/components/StatusBar";
import { RecordButton } from "@/components/RecordButton";
import { Waveform } from "@/components/Waveform";
import { LiveTranscription } from "@/components/LiveTranscription";
import { SentenceHistory } from "@/components/SentenceHistory";
import { NudgesCard } from "@/components/NudgesCard";
import { PermissionModal } from "@/components/PermissionModal";
import { Settings } from "@/components/Settings";
import { TranscriptSentence, Nudge, ConversationState } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon } from "lucide-react";

const DEFAULT_WEBHOOK_URL = "https://markthepioneer.app.n8n.cloud/webhook/vapi-transcript";

export default function Home() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [sentences, setSentences] = useState<TranscriptSentence[]>([]);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [isConnected, setIsConnected] = useState(true);
  const [shouldFlash, setShouldFlash] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [permissionError, setPermissionError] = useState<string | undefined>();
  const [audioData, setAudioData] = useState<Uint8Array>(new Uint8Array(128));
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState(() => {
    const saved = localStorage.getItem("webhookUrl");
    // If the saved URL is the old incorrect one, reset to the correct default
    if (saved === "https://markthepioneer.app.n8n.cloud/webhook-test/vapi-transcript") {
      localStorage.removeItem("webhookUrl");
      return DEFAULT_WEBHOOK_URL;
    }
    return saved || DEFAULT_WEBHOOK_URL;
  });
  const [webhookEnabled, setWebhookEnabled] = useState(() => {
    const saved = localStorage.getItem("webhookEnabled");
    return saved !== "false"; // Default to true if not set
  });
  const [smsEnabled, setSmsEnabled] = useState(() => {
    const saved = localStorage.getItem("smsEnabled");
    return saved === "true";
  });
  const [phoneNumber, setPhoneNumber] = useState(() => {
    return localStorage.getItem("phoneNumber") || "";
  });
  
  // AI Coaching State
  const [nudges, setNudges] = useState<Nudge[]>([]);
  const [conversationState, setConversationState] = useState<ConversationState>({
    callStage: "intro",
    bant: {
      budget: false,
      authority: false,
      need: false,
      timeline: false,
    },
    agendaSet: false,
    competitorsMentioned: [],
    personalCues: [],
    objections: [],
    repWordCount: 0,
    prospectWordCount: 0,
    startTime: Date.now(),
    topicsCovered: [],
  });
  
  const { toast } = useToast();
  const recognitionRef = useRef<any>(null);
  const sessionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const partialTranscriptRef = useRef("");
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const sentenceQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      toast({
        title: "Browser Not Supported",
        description: "Your browser doesn't support speech recognition. Please use Chrome, Edge, or Safari.",
        variant: "destructive",
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + " ";
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        partialTranscriptRef.current += finalTranscript;
        setTranscript(partialTranscriptRef.current + interimTranscript);
        
        const detectedSentences = detectSentences(finalTranscript);
        if (detectedSentences.length > 0) {
          // Queue sentences for sequential processing to prevent race conditions
          for (const sentence of detectedSentences) {
            sentenceQueueRef.current = sentenceQueueRef.current
              .then(() => sendSentenceToWebhook(sentence))
              .catch((error) => {
                // Log error but don't break the queue
                console.error("[Queue] Error processing sentence:", error);
              });
          }
        }
      } else {
        setTranscript(partialTranscriptRef.current + interimTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      
      if (event.error === "not-allowed") {
        setPermissionError("Microphone access was denied");
        setShowPermissionModal(true);
        setIsRecording(false);
      } else if (event.error !== "no-speech") {
        toast({
          title: "Recognition Error",
          description: `An error occurred: ${event.error}`,
          variant: "destructive",
        });
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [toast]);

  useEffect(() => {
    if (isRecording) {
      sessionTimerRef.current = setInterval(() => {
        setSessionDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (sessionTimerRef.current) {
        clearInterval(sessionTimerRef.current);
      }
      setSessionDuration(0);
    }

    return () => {
      if (sessionTimerRef.current) {
        clearInterval(sessionTimerRef.current);
      }
    };
  }, [isRecording]);

  const detectSentences = (text: string): string[] => {
    const sentenceEnders = /[.!?]+\s+/g;
    const matches = text.split(sentenceEnders);
    return matches
      .map(s => s.trim())
      .filter(s => s.length > 0 && s.split(" ").length >= 3);
  };

  const analyzeSentenceWithAI = async (sentenceText: string) => {
    try {
      console.log("[AI Analysis] Starting analysis for:", sentenceText.substring(0, 50));
      
      // Use functional state updater to get the latest conversation state
      const currentState = await new Promise<ConversationState>((resolve) => {
        setConversationState(state => {
          resolve(state);
          return state;
        });
      });

      const elapsedTime = Math.floor((Date.now() - currentState.startTime) / 1000);
      console.log("[AI Analysis] Calling API at elapsed time:", elapsedTime);
      
      const res = await apiRequest("POST", "/api/analyze", {
        sentence: sentenceText,
        conversationState: currentState,
        elapsedTime,
        smsEnabled,
        phoneNumber,
      });
      
      // Parse the JSON response
      const response: any = await res.json();
      
      console.log("[AI Analysis] Received response with", response.nudges?.length || 0, "nudges");
      
      // Check SMS delivery status and show error if failed
      if (response.smsDeliveryStatus?.attempted && !response.smsDeliveryStatus.success) {
        toast({
          title: "SMS Delivery Failed",
          description: response.smsDeliveryStatus.error || "Could not send SMS notification",
          variant: "destructive",
        });
      }
      
      // Add new nudges to the state
      if (response.nudges && response.nudges.length > 0) {
        console.log("[AI Analysis] Adding nudges to state:", response.nudges);
        setNudges(prev => [...response.nudges, ...prev]);
      }
      
      // Update conversation state using functional updater to merge with latest state
      if (response.updatedState) {
        setConversationState(prevState => ({
          ...prevState,
          ...response.updatedState,
          // Ensure we don't lose data from concurrent updates
          startTime: prevState.startTime, // Keep original start time
        }));
      }
    } catch (error) {
      console.error("[AI Analysis] Failed to analyze sentence:", error);
      // Silently fail - don't interrupt the recording experience
    }
  };

  const sendSentenceToWebhook = async (sentenceText: string) => {
    const sentence: TranscriptSentence = {
      id: `${Date.now()}-${Math.random()}`,
      text: sentenceText,
      timestamp: Date.now(),
      status: webhookEnabled ? "pending" : "sent", // Mark as sent immediately if webhook disabled
    };

    setSentences(prev => [sentence, ...prev]);
    setShouldFlash(true);
    setTimeout(() => setShouldFlash(false), 600);

    // Always run AI analysis
    analyzeSentenceWithAI(sentenceText);

    // Skip webhook if disabled
    if (!webhookEnabled) {
      console.log(`[Client] Webhook disabled - skipping send for: "${sentenceText.substring(0, 50)}..."`);
      return;
    }

    // Log the URL being used for debugging
    console.log(`[Client] Sending sentence to webhook: ${webhookUrl}`);
    console.log(`[Client] Sentence text: "${sentenceText}"`);

    try {
      await apiRequest("POST", "/api/webhook/send", {
        text: sentenceText,
        timestamp: sentence.timestamp,
        webhookUrl: webhookUrl,
      });

      setSentences(prev =>
        prev.map(s => s.id === sentence.id ? { ...s, status: "sent" as const } : s)
      );
      setIsConnected(true);
    } catch (error: any) {
      console.error("Failed to send to webhook:", error);
      
      // Check if it's a 404 error (webhook doesn't exist)
      const errorMessage = error.message || "Failed to send";
      const is404Error = errorMessage.includes("404") || errorMessage.includes("not found");
      
      setSentences(prev =>
        prev.map(s =>
          s.id === sentence.id
            ? { ...s, status: "failed" as const, error: errorMessage }
            : s
        )
      );
      setIsConnected(false);
      
      // Show more helpful error messages
      toast({
        title: is404Error ? "Webhook Not Found" : "Webhook Error",
        description: is404Error 
          ? "The n8n webhook endpoint doesn't exist. Please verify the webhook URL is correct and active in n8n."
          : "Failed to send sentence to webhook. Check your connection and try again.",
        variant: "destructive",
      });
    }
  };

  const dismissNudge = (id: string) => {
    setNudges(prev => prev.map(n => n.id === id ? { ...n, dismissed: true } : n));
  };

  // Auto-expire nudges
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setNudges(prev => 
        prev.map(n => 
          !n.dismissed && n.autoExpireAt && n.autoExpireAt < now
            ? { ...n, dismissed: true }
            : n
        )
      );
    }, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);

  // Reset conversation state when recording starts
  useEffect(() => {
    if (isRecording && sessionDuration === 0) {
      setConversationState({
        callStage: "intro",
        bant: {
          budget: false,
          authority: false,
          need: false,
          timeline: false,
        },
        agendaSet: false,
        competitorsMentioned: [],
        personalCues: [],
        objections: [],
        repWordCount: 0,
        prospectWordCount: 0,
        startTime: Date.now(),
        topicsCovered: [],
      });
      setNudges([]);
      // Reset the sentence queue
      sentenceQueueRef.current = Promise.resolve();
    }
  }, [isRecording, sessionDuration]);

  useEffect(() => {
    const updateWaveform = () => {
      if (analyserRef.current && isRecording) {
        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);
        setAudioData(new Uint8Array(dataArray));
        animationFrameRef.current = requestAnimationFrame(updateWaveform);
      }
    };

    if (isRecording) {
      updateWaveform();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRecording]);

  const mediaStreamRef = useRef<MediaStream | null>(null);

  const setupAudioAnalyser = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      mediaStreamRef.current = stream;
      
      return { success: true, stream };
    } catch (error: any) {
      console.error("Audio setup error:", error);
      return { success: false, error: error.message || "Failed to access microphone" };
    }
  };

  const startRecording = async () => {
    const result = await setupAudioAnalyser();
    
    if (!result.success) {
      setPermissionError(result.error);
      setShowPermissionModal(true);
      setPermissionGranted(false);
      return;
    }

    partialTranscriptRef.current = "";
    setTranscript("");
    
    try {
      recognitionRef.current?.start();
      setIsRecording(true);
      setShowPermissionModal(false);
      setPermissionError(undefined);
      setPermissionGranted(true);
    } catch (error: any) {
      console.error("Failed to start recognition:", error);
      toast({
        title: "Error",
        description: "Failed to start speech recognition",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    
    analyserRef.current = null;
  };

  const toggleRecording = useCallback(async () => {
    if (!isSupported) return;

    if (isRecording) {
      stopRecording();
    } else {
      if (permissionGranted) {
        await startRecording();
      } else {
        setShowPermissionModal(true);
        setPermissionError(undefined);
      }
    }
  }, [isRecording, isSupported, permissionGranted]);

  const handlePermissionRetry = async () => {
    await startRecording();
  };

  const handleWebhookUrlChange = (url: string) => {
    console.log(`[Client] Webhook URL updated to: ${url}`);
    setWebhookUrl(url);
    localStorage.setItem("webhookUrl", url);
  };

  const handleWebhookEnabledChange = (enabled: boolean) => {
    console.log(`[Client] Webhook enabled: ${enabled}`);
    setWebhookEnabled(enabled);
    localStorage.setItem("webhookEnabled", enabled.toString());
  };

  const handleSmsEnabledChange = (enabled: boolean) => {
    setSmsEnabled(enabled);
    localStorage.setItem("smsEnabled", enabled.toString());
  };

  const handlePhoneNumberChange = (phone: string) => {
    setPhoneNumber(phone);
    localStorage.setItem("phoneNumber", phone);
  };

  // Log the initial webhook URL on component mount
  useEffect(() => {
    console.log(`[Client] Using webhook URL: ${webhookUrl}`);
    console.log(`[Client] Default webhook URL: ${DEFAULT_WEBHOOK_URL}`);
  }, []);

  const handlePermissionCancel = () => {
    setShowPermissionModal(false);
    setPermissionError(undefined);
    setIsRecording(false);
  };

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        toggleRecording();
      }
    };

    document.addEventListener("keydown", handleKeyPress);
    return () => document.removeEventListener("keydown", handleKeyPress);
  }, [toggleRecording]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <StatusBar
        isConnected={isConnected}
        sessionDuration={isRecording ? sessionDuration : undefined}
        webhookUrl={webhookUrl}
      />
      
      <main className="flex-1 overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 md:py-12">
          <div className="relative">
            <div className="absolute right-0 top-0">
              <Button
                data-testid="button-settings"
                variant="outline"
                size="icon"
                onClick={() => setShowSettings(true)}
                aria-label="Settings"
              >
                <SettingsIcon className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold mb-2">Audio Transcription Agent</h1>
              <p className="text-sm text-muted-foreground">
                Real-time speech to text with automatic webhook delivery
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center mb-8 space-y-6">
            <RecordButton
              isRecording={isRecording}
              onToggle={toggleRecording}
              disabled={!isSupported}
            />
            
            <Waveform isActive={isRecording} audioData={audioData} />
          </div>

          <PermissionModal
            open={showPermissionModal}
            onRetry={handlePermissionRetry}
            onCancel={handlePermissionCancel}
            error={permissionError}
          />

          <Settings
            open={showSettings}
            onOpenChange={setShowSettings}
            webhookUrl={webhookUrl}
            onWebhookUrlChange={handleWebhookUrlChange}
            defaultWebhookUrl={DEFAULT_WEBHOOK_URL}
            webhookEnabled={webhookEnabled}
            onWebhookEnabledChange={handleWebhookEnabledChange}
            smsEnabled={smsEnabled}
            onSmsEnabledChange={handleSmsEnabledChange}
            phoneNumber={phoneNumber}
            onPhoneNumberChange={handlePhoneNumberChange}
          />

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="md:col-span-1">
              <LiveTranscription
                transcript={transcript}
                isRecording={isRecording}
                shouldFlash={shouldFlash}
              />
            </div>
            
            <div className="md:col-span-1">
              <SentenceHistory sentences={sentences} />
            </div>

            <div className="md:col-span-2 lg:col-span-1">
              <NudgesCard
                nudges={nudges}
                conversationState={conversationState}
                onDismissNudge={dismissNudge}
              />
            </div>
          </div>

          <div className="mt-8 text-center text-xs text-muted-foreground">
            <p>Press <kbd className="px-2 py-1 bg-muted rounded text-foreground">Space</kbd> to start/stop recording</p>
          </div>
        </div>
      </main>
    </div>
  );
}
