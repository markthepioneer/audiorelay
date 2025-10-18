# Design Guidelines: Audio Transcription Listening Agent

## Design Approach
**Reference-Based + System Hybrid**: Drawing inspiration from productivity tools like Linear and Notion combined with audio apps like Otter.ai and Descript. Focus on clarity, real-time feedback, and minimal cognitive load during active listening sessions.

## Core Design Principles
- **Immediate State Clarity**: User always knows if recording is active, paused, or stopped
- **Non-Intrusive Monitoring**: Interface supports background operation while remaining accessible
- **Trust Through Transparency**: Show exactly what's being captured and sent

## Color Palette

**Dark Mode Primary** (default):
- Background: 222 15% 8%
- Surface: 222 13% 12%
- Surface Elevated: 222 12% 16%
- Primary Action: 142 76% 45% (green for recording states)
- Text Primary: 0 0% 95%
- Text Secondary: 0 0% 65%
- Border: 222 10% 20%

**Light Mode**:
- Background: 0 0% 98%
- Surface: 0 0% 100%
- Primary Action: 142 65% 40%
- Text Primary: 222 25% 15%
- Text Secondary: 222 15% 45%

**Semantic Colors**:
- Recording Active: 0 85% 60% (pulsing red indicator)
- Sentence Sent: 142 76% 45% (success green)
- Webhook Error: 25 95% 55% (warning orange)

## Typography
**Fonts**: Inter (via Google Fonts) for all text
- Page Title: text-2xl font-semibold (24px)
- Section Headers: text-lg font-medium (18px)
- Transcription Text: text-base font-normal (16px, line-height-relaxed for readability)
- Status Labels: text-sm font-medium uppercase tracking-wide
- Timestamps: text-xs text-secondary (12px)

## Layout System
**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 consistently
- Component padding: p-6 to p-8
- Section gaps: space-y-6
- Card spacing: gap-4
- Tight groupings: gap-2

**Container Structure**:
- Max width: max-w-4xl mx-auto (optimized for reading transcriptions)
- Side padding: px-4 on mobile, px-6 on desktop
- Vertical rhythm: py-8 to py-12

## Component Library

### Recording Control Panel
**Central Command Interface**:
- Large circular record button (96px diameter on desktop, 80px mobile)
- Three states with distinct visual treatments:
  - Idle: Outlined circle with microphone icon, subtle hover scale
  - Recording: Filled red circle with pulsing animation ring, waveform visualization
  - Processing: Animated spinner overlay
- Status text below button: "Ready to Listen" / "Recording..." / "Processing"
- Visual feedback: Animated audio waveform bars (5-7 bars) that respond to audio input

### Live Transcription Display
**Primary Content Area**:
- Card-based container with subtle elevation
- Monospace-like font treatment for transcription accuracy
- Auto-scrolling text area showing real-time transcription
- Sentence completion highlights: Brief green flash when sentence is detected and sent
- Empty state: Placeholder text with microphone icon "Start recording to see live transcription"

### Sentence History Panel
**Secondary Information Display**:
- Chronological list of sent sentences (newest first)
- Each entry contains:
  - Sentence text with line-clamp-2 for long content
  - Timestamp (relative: "2 seconds ago" / "5 minutes ago")
  - Webhook status indicator (checkmark icon for success, alert icon for failure)
  - Expand/collapse for full sentence view
- Dividers between entries using subtle border
- Max height with scroll: max-h-96 overflow-y-auto

### Status Bar
**Top Navigation/Info Bar**:
- Webhook connection status (green dot + "Connected" / red dot + "Disconnected")
- Session duration counter when recording
- Settings icon (right-aligned) for future configuration

### Settings Modal (Future Enhancement Reference)
- Webhook URL configuration
- Audio input device selection
- Sentence detection sensitivity slider
- Dark/Light mode toggle

## Visual Feedback & Interactions

### Recording State Animations
- Button hover: scale-105 transform with transition-transform duration-200
- Recording pulse: Concentric rings expanding outward (opacity fade) at 1.5s intervals
- Waveform bars: Individual bar height animations synced to audio amplitude (stagger by 50ms)

### Sentence Detection Feedback
- Flash effect: Quick scale-up and fade from green when sentence is sent
- Subtle sound effect consideration: Optional success chime (can be muted)

### Microphone Permission Flow
- Modal overlay with clear explanation and browser permission prompt
- Retry mechanism if permission denied
- Helpful error messages with troubleshooting steps

## Accessibility Considerations
- ARIA labels for recording states ("Start Recording", "Stop Recording")
- Keyboard shortcuts: Spacebar to start/stop recording
- Screen reader announcements for sentence detection events
- High contrast mode support for status indicators
- Focus visible states on all interactive elements

## Responsive Behavior
**Mobile (< 768px)**:
- Single column layout
- Collapsible history panel (starts collapsed to save space)
- Record button remains prominent and centered
- Transcription display takes full width with reduced padding

**Desktop (≥ 768px)**:
- Two-column layout option: Live transcription (65%) + History sidebar (35%)
- Larger waveform visualization
- More generous whitespace and padding

## Images
No hero images required. This is a utility-focused application where functional clarity takes priority. All visual elements are UI components and real-time data visualizations.

**Icon Requirements**:
- Microphone icon (recording button)
- Waveform/sound bars (audio visualization)
- Checkmark icon (success states)
- Alert/warning icon (error states)
- Settings gear icon
Use Heroicons for consistency

## Performance Considerations
- Minimize animations during active recording to preserve CPU for audio processing
- Lazy load history entries if list exceeds 50 items
- Debounce transcription updates to prevent excessive re-renders

This design creates a focused, professional transcription tool that prioritizes real-time feedback and operational clarity while maintaining visual polish.