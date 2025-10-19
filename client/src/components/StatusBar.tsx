import { Settings, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface StatusBarProps {
  isConnected: boolean;
  sessionDuration?: number;
  webhookUrl?: string;
}

export function StatusBar({ isConnected, sessionDuration, webhookUrl }: StatusBarProps) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const initialTheme = savedTheme || "dark";
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <header className="border-b bg-card">
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className={`h-2 w-2 rounded-full ${
                  isConnected ? "bg-primary" : "bg-destructive"
                } animate-pulse`}
                data-testid="indicator-connection-status"
              />
              <span className="text-sm font-medium" data-testid="text-connection-status">
                {isConnected ? "Connected" : "Disconnected"}
              </span>
            </div>
            
            {sessionDuration !== undefined && sessionDuration > 0 && (
              <>
                <div className="h-4 w-px bg-border" />
                <span className="text-sm text-muted-foreground" data-testid="text-session-duration">
                  {formatDuration(sessionDuration)}
                </span>
              </>
            )}

            {webhookUrl && (
              <>
                <div className="h-4 w-px bg-border" />
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Webhook:</span>
                  <span className="text-xs font-mono text-primary truncate max-w-[200px]" title={webhookUrl}>
                    {webhookUrl.replace(/^https?:\/\//, '')}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              data-testid="button-theme-toggle"
              size="icon"
              variant="ghost"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>
            
            <Button
              data-testid="button-settings"
              size="icon"
              variant="ghost"
              aria-label="Settings"
              disabled
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
