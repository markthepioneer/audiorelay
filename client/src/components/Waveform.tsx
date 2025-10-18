interface WaveformProps {
  isActive: boolean;
  barCount?: number;
  audioData?: Uint8Array;
}

export function Waveform({ isActive, barCount = 7, audioData }: WaveformProps) {
  if (!isActive) return null;

  const getBarHeight = (index: number): number => {
    if (!audioData || audioData.length === 0) {
      return 20;
    }

    const segmentSize = Math.floor(audioData.length / barCount);
    const start = index * segmentSize;
    const end = start + segmentSize;
    const segment = audioData.slice(start, end);
    
    const average = segment.reduce((sum, val) => sum + val, 0) / segment.length;
    const normalized = average / 255;
    
    return Math.max(20, normalized * 100);
  };

  return (
    <div 
      className="flex items-center justify-center gap-1 h-12"
      data-testid="waveform-visualization"
    >
      {Array.from({ length: barCount }).map((_, i) => {
        const height = getBarHeight(i);
        
        return (
          <div
            key={i}
            className="w-1 bg-primary rounded-full transition-all duration-75"
            style={{
              height: `${height}%`,
            }}
          />
        );
      })}
    </div>
  );
}
