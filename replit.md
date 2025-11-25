# Audio Transcription Listening Agent

## Overview

A real-time audio transcription web application with AI-powered sales coaching that captures speech through the browser's microphone, transcribes it using the Web Speech API, and provides intelligent, contextual coaching nudges for sales conversations. The application sends complete sentences to configurable webhook endpoints while analyzing conversation patterns in real-time to deliver actionable sales coaching based on BANT/MEDDIC methodologies.

Built as a single-page application with a React frontend and Express backend, focusing on clarity, real-time feedback, and intelligent sales performance improvement.

## Key Features

### Real-Time Audio Transcription
- Browser-native speech recognition with continuous listening
- Automatic sentence detection and segmentation
- Live transcription display with visual feedback
- Sentence history with webhook delivery status tracking

### AI-Powered Sales Coaching
- **Intelligent Nudge Generation**: Real-time analysis of conversation flow to generate contextual coaching suggestions
- **BANT Tracking**: Automatic detection and tracking of Budget, Authority, Need, and Timeline discussions
- **Talk-Time Monitoring**: Tracks speaking ratio between rep and prospect with alerts when rep exceeds 70%
- **Conversation Stage Detection**: Automatically identifies call stage (intro, discovery, demo, close)
- **Smart Pattern Recognition**:
  - Missing agenda detection (first 90 seconds)
  - Competitor mentions with battle-card suggestions
  - Objection classification (price, priority, competitor, timing)
  - Personal connection opportunities (hobbies, location, family)
  - Emotional language detection and follow-up suggestions
  - Call-to-action reminders before call end
  - Storytelling opportunities during technical monologues
  
### Priority-Based Coaching System
- **Critical Nudges** (Red): Missing agenda, >70% talk time, no clear next steps
- **Important Nudges** (Yellow): BANT gaps, competitor mentions, objections
- **Suggestions** (Blue): Personal cues, storytelling opportunities, emotional follow-ups
- **Auto-Expiry**: Suggestions automatically dismiss after 60 seconds if not addressed
- **Manual Dismiss**: Users can manually dismiss any nudge

### Configurable Webhook Integration
- **Enable/Disable Toggle**: Webhook can be temporarily disconnected via Settings for testing or auditing
- Default n8n webhook endpoint with easy customization
- Test webhook endpoint for local development
- Real-time delivery status tracking
- Detailed error handling with 404 detection
- When disabled, AI coaching still runs but sentences are not sent externally

### SMS Notifications
- **Real-Time Text Alerts**: Receive critical coaching nudges via SMS during live sales calls
- **Configurable in Settings**: Enable/disable SMS and set phone number
- **Flexible Phone Input**: Accepts various formats (4067506135, +14067506135, (406) 750-6135) - normalized server-side to E.164
- **Critical Nudges Only**: Only the most important coaching alerts are sent to avoid notification fatigue
- **Twilio Integration**: Powered by Twilio for reliable SMS delivery
- **Persistent Preferences**: SMS settings saved in localStorage for convenience

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, using Vite as the build tool and bundler.

**UI Component System**: shadcn/ui components built on Radix UI primitives, providing accessible, customizable components styled with Tailwind CSS. The design follows a "New York" style variant with dark mode as the default theme.

**State Management**: Local component state with React hooks (useState, useEffect, useRef). React Query (@tanstack/react-query) is configured for server state management, though the current implementation primarily uses client-side operations.

**Routing**: Wouter for lightweight client-side routing with a single home route and 404 fallback.

**Speech Recognition**: Browser-native Web Speech API (SpeechRecognition/webkitSpeechRecognition) for continuous, real-time audio transcription with interim results. The application detects sentence completion and automatically sends finalized text to webhooks.

**Audio Visualization**: Web Audio API for real-time waveform visualization, using AudioContext and AnalyserNode to capture frequency data during recording sessions.

**Design System**: Custom design guidelines inspired by Linear, Notion, Otter.ai, and Descript. Implements a consistent spacing system (Tailwind units), semantic color palette for recording states, and Inter font family throughout.

### Backend Architecture

**Server Framework**: Express.js running on Node.js with ES modules.

**API Structure**: 
- `/api/webhook/send` - Proxy endpoint that forwards transcribed sentences to external webhook URLs with proper error handling and validation
- `/api/analyze` - AI analysis endpoint that processes sentences and generates coaching nudges using OpenAI (gpt-5 model). Also sends SMS notifications for critical nudges when enabled.
- `/api/test-webhook` - Local test endpoint for webhook development and testing

**Request Validation**: Zod schemas for type-safe request/response validation, ensuring data integrity between client and server.

**Development Setup**: Custom Vite integration in development mode with HMR support, middleware mode for seamless dev experience. Production builds serve static files from the dist directory.

**Session Management**: In-memory session tracking for recording duration and connection status, though no persistent user sessions are currently implemented.

**Storage Layer**: Abstract storage interface (IStorage) with in-memory implementation (MemStorage) for users, designed to be swappable with database-backed implementations. Currently includes user CRUD operations but not actively used in the transcription flow.

### Data Storage Solutions

**Current State**: Pure in-memory storage with no persistent database. Transcription sentences are maintained in client-side component state only.

**Database Configuration**: Drizzle ORM configured for PostgreSQL via @neondatabase/serverless connector. Schema file and migration setup exist but are not actively used in current implementation. The application is prepared to add PostgreSQL persistence through Drizzle when needed.

**Schema Design**: Zod schemas define the data contracts:
- TranscriptSentence: id, text, timestamp, status (pending/sent/failed), optional error message
- WebhookRequest/Response: structured payload for webhook communication
- Nudge: id, priority (critical/important/suggestion), category, message, timestamp, dismissed status, optional auto-expiry
- ConversationState: call stage, BANT tracking, agenda status, competitors mentioned, personal cues, objections, word counts, topics covered
- AIAnalysisRequest/Response: structured payload for AI analysis with conversation context, includes optional SMS preferences (smsEnabled, phoneNumber)
- UserPreferences: smsNotificationsEnabled (boolean), phoneNumber (optional E.164 string)

### Authentication and Authorization

**Current State**: No authentication or authorization mechanisms implemented. The application is designed for single-user, client-side operation without login requirements or user management.

**Prepared Infrastructure**: User schema exists in storage layer with username-based lookup capability, suggesting future multi-user support may be planned but is not currently active.

### External Dependencies

**Third-Party UI Libraries**:
- Radix UI component primitives (dialogs, dropdowns, tooltips, etc.)
- Embla Carousel for potential carousel functionality
- cmdk for command palette interfaces
- class-variance-authority and clsx for dynamic className composition

**Styling**:
- Tailwind CSS v3 for utility-first styling
- PostCSS with autoprefixer for CSS processing
- Google Fonts (Inter) for typography

**Build Tools**:
- Vite for development server and production bundling
- esbuild for server-side bundling
- TypeScript for type checking across the stack

**Webhook Integration**: Application sends POST requests to external webhook URLs (default: `https://markthepioneer.app.n8n.cloud/webhook/vapi-transcript`) with JSON payloads containing transcribed text and timestamps. Webhook URL is configurable via Settings modal with localStorage persistence. Error handling captures and displays webhook delivery failures to the user.

**AI Integration**: Real-time sales coaching powered by OpenAI (gpt-5 model) via Replit AI Integrations. The application analyzes transcribed sentences in real-time using AI to generate contextual coaching nudges based on sales best practices (BANT/MEDDIC methodologies). No external API key required - uses Replit-managed OpenAI endpoint with charges billed to Replit credits.

**SMS Integration**: Twilio integration for sending critical coaching nudges via SMS. Requires Twilio credentials stored as environment secrets (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER). SMS notifications are sent only for critical-priority nudges when enabled by the user in Settings. User's phone number and SMS preferences are stored in localStorage.

**Browser APIs**:
- Web Speech API (SpeechRecognition) - primary transcription engine
- Web Audio API (AudioContext, AnalyserNode) - audio visualization
- MediaStream API - microphone access and permission handling

**Development Tools** (Replit-specific):
- @replit/vite-plugin-runtime-error-modal
- @replit/vite-plugin-cartographer
- @replit/vite-plugin-dev-banner

**Date Handling**: date-fns for timestamp formatting and relative time display.

**Form Handling**: React Hook Form with Hookform Resolvers for potential form implementations (not actively used in current transcription interface).