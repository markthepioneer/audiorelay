# Audio Transcription Listening Agent

## Overview

A real-time audio transcription web application that captures speech through the browser's microphone, transcribes it using the Web Speech API, and sends complete sentences to configurable webhook endpoints. The application provides immediate visual feedback on recording status, live transcription display, and sentence history with delivery tracking.

Built as a single-page application with a React frontend and Express backend, focusing on clarity, real-time feedback, and non-intrusive monitoring of the transcription process.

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

**API Structure**: RESTful endpoint at `/api/webhook/send` that acts as a proxy, forwarding transcribed sentences to external webhook URLs with proper error handling and validation.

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

**Webhook Integration**: Application sends POST requests to external webhook URLs (currently hardcoded to an n8n.cloud endpoint) with JSON payloads containing transcribed text and timestamps. Error handling captures and displays webhook delivery failures to the user.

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