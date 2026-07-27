# ALLMIND — Armored Core Neural Interface

Jarvis-style combat HUD with a **real AI agent brain**, persistent memory, tools, **ElevenLabs custom TTS**, and a **Telegram low-signal text channel**.

## Quick start

```bash
cp .env.example .env
# set OPENAI_API_KEY (or OpenRouter-compatible key + OPENAI_BASE_URL)
# set ELEVENLABS_API_KEY (+ optional custom ELEVENLABS_VOICE_ID)
# optional: TELEGRAM_BOT_TOKEN + TELEGRAM_ALLOWED_USER_IDS

npm install
npm run dev
```

- HUD: http://localhost:5173  
- Agent API: http://localhost:8787/api/health  

## Settings (API keys)

Open the **gear icon** next to the LLM status in the HUD top bar.

- **LLM providers** — OpenAI, OpenRouter, Anthropic (via compatible gateway), Google Gemini (OpenAI-compatible), Groq, or custom base URL
- **Voice / TTS** — ElevenLabs key + voice id
- **Telegram** — bot token + allowed user ids

Keys are saved locally in `data/settings.json` (gitignored). LLM/TTS apply immediately; Telegram token needs an agent restart.

1. Create an API key at [elevenlabs.io](https://elevenlabs.io)
2. Prefer **Voice Design** (or Instant Clone of a voice you own/license):
   - Prompt idea: *Calm, precise, slightly clinical male neural interface AI. Neutral-British cadence. Low warmth, measured pacing, no cartoon affect.*
3. Set in `.env`:
   - `ELEVENLABS_API_KEY=…`
   - `ELEVENLABS_VOICE_ID=…` (defaults to library voice **Adam** until you lock your design)
   - `ELEVENLABS_MODEL=eleven_flash_v2_5` (low-latency agent replies)
4. HUD replies stream from `POST /api/tts`. If TTS is offline, the browser Web Speech fallback is used.
5. Telegram sends a voice note after the text reply when `TELEGRAM_VOICE_REPLIES=true` (default) and TTS is configured.

### Telegram (poor data / text fallback)

1. Message [@BotFather](https://t.me/BotFather) → `/newbot` → copy token into `TELEGRAM_BOT_TOKEN`
2. Get your user id from [@userinfobot](https://t.me/userinfobot) → `TELEGRAM_ALLOWED_USER_IDS=123456789`
3. Restart `npm run agent` (or `npm run dev`)
4. Open your bot and send a directive — same ALLMIND brain + shared durable memory as the HUD

## What works now

| Feature | Notes |
|--------|--------|
| LLM chat | OpenAI-compatible Chat Completions + tool loop |
| Custom TTS | ElevenLabs Flash voice via `/api/tts` (+ Web Speech fallback) |
| Voice I/O | Browser mic + neural spoken replies |
| Memory | SQLite durable facts across HUD + Telegram |
| Tasks / reminders | Create, list, complete |
| Web search | DuckDuckGo Instant Answer |
| Weather | Open-Meteo |
| Mission briefing + 3D AC bay | HUD modes |
| Telegram channel | Text + optional ALLMIND voice notes |

## Architecture

```
HUD / Voice ──┐
              ├──► Express agent (tools + memory + ElevenLabs TTS) ──► OpenAI-compatible LLM
Telegram ─────┘
```

## Scripts

- `npm run dev` — HUD + agent together  
- `npm run dev:hud` — UI only  
- `npm run agent` — API + Telegram only  

See [ROADMAP.md](./ROADMAP.md) for the full assistant feature plan.
