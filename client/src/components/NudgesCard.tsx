import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, AlertCircle, AlertTriangle, Lightbulb, TrendingUp } from "lucide-react";
import type { Nudge, ConversationState } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

interface NudgesCardProps {
  nudges: Nudge[];
  conversationState: ConversationState;
  onDismissNudge: (id: string) => void;
}

const priorityConfig = {
  critical: {
    icon: AlertCircle,
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    borderColor: "border-l-red-500",
  },
  important: {
    icon: AlertTriangle,
    color: "text-yellow-500",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-l-yellow-500",
  },
  suggestion: {
    icon: Lightbulb,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    borderColor: "border-l-blue-500",
  },
};

export function NudgesCard({ nudges, conversationState, onDismissNudge }: NudgesCardProps) {
  const activeNudges = nudges.filter((n) => !n.dismissed);
  const talkTimeRatio = conversationState.repWordCount + conversationState.prospectWordCount > 0
    ? Math.round((conversationState.repWordCount / (conversationState.repWordCount + conversationState.prospectWordCount)) * 100)
    : 0;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="text-lg font-medium">Real-Time Coaching</CardTitle>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground" data-testid="text-talk-ratio">
            Talk: {talkTimeRatio}%
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-4">
          {activeNudges.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <Lightbulb className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">
                No active nudges. Keep the conversation flowing!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeNudges.map((nudge) => {
                const config = priorityConfig[nudge.priority];
                const Icon = config.icon;

                return (
                  <div
                    key={nudge.id}
                    data-testid={`nudge-${nudge.id}`}
                    className={`
                      relative rounded-md border-l-4 ${config.borderColor} ${config.bgColor} 
                      p-3 pr-10 transition-all hover-elevate
                    `}
                  >
                    <div className="flex items-start gap-2 mb-2">
                      <Icon className={`h-4 w-4 mt-0.5 ${config.color} flex-shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <Badge
                          variant="outline"
                          className="text-xs mb-1.5"
                          data-testid={`badge-category-${nudge.id}`}
                        >
                          {nudge.category}
                        </Badge>
                        <p className="text-sm leading-relaxed" data-testid={`text-message-${nudge.id}`}>
                          {nudge.message}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-6 w-6"
                      onClick={() => onDismissNudge(nudge.id)}
                      data-testid={`button-dismiss-${nudge.id}`}
                      aria-label="Dismiss nudge"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* BANT Progress Tracker */}
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground">BANT Progress</span>
            <span className="text-xs text-muted-foreground" data-testid="text-bant-score">
              {Object.values(conversationState.bant).filter(Boolean).length}/4
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(["budget", "authority", "need", "timeline"] as const).map((item) => (
              <div
                key={item}
                data-testid={`bant-${item}`}
                className={`
                  h-1.5 rounded-full transition-colors
                  ${conversationState.bant[item] ? "bg-green-500" : "bg-muted"}
                `}
                title={`${item.charAt(0).toUpperCase() + item.slice(1)}: ${
                  conversationState.bant[item] ? "Covered" : "Not covered"
                }`}
              />
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1 mt-1">
            {["B", "A", "N", "T"].map((letter, index) => (
              <span
                key={letter}
                className="text-center text-[10px] text-muted-foreground font-medium"
              >
                {letter}
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
