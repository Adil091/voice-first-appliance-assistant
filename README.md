# Voice-First Appliance Setup Assistant

> India Runs on Voice (Scaler × Wispr Flow)

A voice-first setup assistant that helps non-technical users configure household appliances through guided spoken instructions.

Instead of forcing users to read long manuals, the assistant provides one step at a time, verifies completion, and only then advances to the next step.

---

# Problem

Most appliance manuals are:

- Long
- Text-heavy
- Difficult for elderly users
- Difficult for non-English speakers
- Frequently ignored

When users get stuck, they often call customer support.

---

# Solution

Voice-First Appliance Setup Assistant converts appliance setup into an interactive guided workflow.

Flow:

Instruction

↓

Confirmation

↓

Verification

↓

Next Step

The assistant never advances until the user confirms the current step.

---

# Core Differentiator

This is NOT a chatbot.

This is a verified task-completion system.

Most assistants give instructions.

This assistant verifies progress before continuing.

---

# Features

## Voice Product Detection

Users can speak:

- Mixer
- Mixi
- Mixer Grinder

and automatically load the correct setup flow.

---

## QR Product Detection

Users can scan a QR code attached to an appliance.

The product is identified instantly without ambiguity.

---

## Guided Setup

The assistant provides:

- One instruction at a time
- Spoken guidance
- Visual guidance
- Confirmation questions

---

## Confirmation Before Advance

Example:

Assistant:

"Did the jar lock securely?"

User:

"Yes"

Assistant:

"Great, let's continue."

Only then does the next step appear.

---

## Human Fallback

At any point a user can say:

- Help
- Stop
- Call someone

The assistant immediately provides support contact information.

---

## Offline-Friendly Fallbacks

If AI becomes unavailable:

- Local intent engine is used
- Demo mode still works
- UI continues functioning

---

# Architecture

```text
User

↓

Voice / QR / Manual Selection

↓

Product Selection

↓

State Machine

↓

Local Intent Engine

↓

Gemini (Only If Needed)

↓

Validation Layer

↓

Verified Action

↓

Next Step

↓

Completion
```

---

# Technology Stack

Frontend:

- HTML
- CSS
- JavaScript

Voice Input:

- Web Speech API

Voice Output:

- SpeechSynthesis

AI:

- Google Gemini

QR Scanning:

- jsQR

Hosting:

- Vercel
- Netlify

Container:

- Docker

---

# Project Structure

```text
voice-first-appliance-assistant/

├── index.html
├── style.css
├── app.js
├── catalog.json
├── generator.html
├── README.md

├── .env.example
├── docker-compose.yml

└── assets/
    └── logo.svg
```

---

# Catalog

Included Products:

1. Mixer Grinder
2. Water Purifier
3. Home Inverter

Each product contains:

- Voice aliases
- QR identifier
- Support number
- Bonus tip
- Guided setup steps

---

# State Machine

Core States:

```text
AWAIT_PRODUCT

↓

AWAIT_START

↓

SETUP_STEP

↓

AWAIT_REPLY

↓

FALLBACK

↓

COMPLETE
```

Only the state machine controls navigation.

The AI never controls screen transitions.

---

# Local Intent Engine

Runs before Gemini.

Examples:

```text
yes
haan
done
```

↓

```text
advance
```

Examples:

```text
repeat
again
dobara
```

↓

```text
repeat
```

Examples:

```text
help
stop
call someone
```

↓

```text
fallback
```

---

# Running Locally

## Option 1 — Docker

Start:

```bash
docker compose up
```

Open:

```text
http://localhost:3000
```

---

## Option 2 — Static Hosting

Deploy:

- Vercel
- Netlify

No backend required.

---

# Environment Variables

Create:

```env
GEMINI_API_KEY=YOUR_API_KEY
```

Example file already exists:

```text
.env.example
```

The application should still start without an API key.

When no key exists:

- Gemini features are disabled
- Local intent mode remains available

---
Recommended Browser:
Google Chrome
---
# Demo Flow

1. Open Application
2. Speak Product Name
3. Confirm Product
4. Follow Guided Steps
5. Verify Each Step
6. Complete Setup
7. Receive Bonus Tip

---

# Failure Handling

Microphone Failure:

- Button fallback available

QR Failure:

- Voice and manual selection available

Gemini Failure:

- Local intent engine activated

No Internet:

- Offline fallback mode available

Browser Limitations:

- Manual controls remain available

---

# Deployment

## Vercel

1. Push repository to GitHub

2. Import GitHub repository into Vercel

3. Deploy

No additional configuration required.

---

# Hackathon Focus

The goal is not appliance support.

The goal is proving that:

> Voice-guided verified task completion is easier than reading traditional manuals.

Appliance setup is the demonstration use case.

---

# Future Scope

- Manual ingestion pipeline
- Manufacturer dashboard
- Automatic step extraction
- Multi-language support
- Appliance analytics
- Customer-support reduction insights

---

# Team Notes

Priority Order:

1. Reliability
2. Working Demo
3. Voice Experience
4. AI Features

A simple working demo is preferred over a complex unreliable system.
