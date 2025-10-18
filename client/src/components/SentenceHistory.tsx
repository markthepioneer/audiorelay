import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, AlertCircle, Clock } from "lucide-react";
import { TranscriptSentence } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";

interface SentenceHistoryProps {
  sentences: TranscriptSentence[];
}

export function SentenceHistory({ sentences }: SentenceHistoryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const formatTimestamp = (timestamp: number) => {
    try {
      return formatDistanceToNow(timestamp, { addSuffix: true });
    } catch {
      return "just now";
    }
  };

  return (
    <Card data-testid="card-sentence-history">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-medium">Sentence History</CardTitle>
          <Badge variant="secondary" data-testid="badge-sentence-count">
            {sentences.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-y-auto space-y-4" data-testid="list-sentence-history">
          {sentences.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Clock className="h-10 w-10 mb-3 opacity-50" />
              <p className="text-sm text-center">
                Complete sentences will appear here
              </p>
            </div>
          ) : (
            sentences.map((sentence, index) => {
              const isExpanded = expandedId === sentence.id;
              const isClamped = sentence.text.length > 100;

              return (
                <div
                  key={sentence.id}
                  data-testid={`sentence-item-${index}`}
                  className="pb-4 last:pb-0 border-b last:border-b-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {sentence.status === "sent" && (
                        <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center">
                          <Check className="h-3 w-3 text-primary" data-testid="icon-success" />
                        </div>
                      )}
                      {sentence.status === "failed" && (
                        <div className="h-5 w-5 rounded-full bg-destructive/10 flex items-center justify-center">
                          <AlertCircle className="h-3 w-3 text-destructive" data-testid="icon-error" />
                        </div>
                      )}
                      {sentence.status === "pending" && (
                        <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center">
                          <Clock className="h-3 w-3 text-muted-foreground" data-testid="icon-pending" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm leading-relaxed ${
                          !isExpanded && isClamped ? "line-clamp-2" : ""
                        }`}
                        data-testid={`text-sentence-${index}`}
                      >
                        {sentence.text}
                      </p>
                      
                      {isClamped && (
                        <button
                          data-testid={`button-toggle-${index}`}
                          onClick={() => setExpandedId(isExpanded ? null : sentence.id)}
                          className="text-xs text-primary hover:underline mt-1"
                        >
                          {isExpanded ? "Show less" : "Show more"}
                        </button>
                      )}
                      
                      <div className="flex items-center gap-2 mt-2">
                        <p className="text-xs text-muted-foreground" data-testid={`text-timestamp-${index}`}>
                          {formatTimestamp(sentence.timestamp)}
                        </p>
                        
                        {sentence.status === "failed" && sentence.error && (
                          <Badge variant="destructive" className="text-xs">
                            {sentence.error}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
