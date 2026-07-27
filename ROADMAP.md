# ALLMIND Assistant Roadmap

Feature plan distilled from what people actually ask for in modern AI assistants (ChatGPT / Claude / Gemini / Copilot / Jarvis-style open source), mapped onto this Armored Core HUD.

## Shipped (v0.2 agent core)

- [x] Conversational LLM behind ALLMIND persona
- [x] Tool-calling agent loop
- [x] Persistent memory (SQLite facts)
- [x] Tasks / reminders
- [x] Web search + weather + clock tools
- [x] Voice input / TTS on HUD
- [x] ElevenLabs custom neural TTS (`/api/tts`, Flash model, Web Speech fallback)
- [x] Telegram text channel (low-signal fallback)
- [x] Telegram ALLMIND voice notes (same ElevenLabs voice)
- [x] Shared memory across HUD + Telegram
- [x] Mission briefing + 3D assembly bay (themed)

## Phase 1 — Everyday assistant depth

- [ ] Streaming token-by-token replies (SSE tokens, not whole message)
- [ ] Conversation / memory viewer panel in HUD
- [ ] Task due alerts pushed to HUD log + Telegram
- [ ] Morning / sortie briefing (proactive digest)
- [ ] Drafting modes: email, message, notes, code
- [ ] Summarize pasted docs / URLs
- [ ] Citations panel for search results
- [ ] User preference profile (tone, units, timezone)

## Phase 2 — Multimodal + richer voice

- [ ] Image understanding (upload / paste into HUD)
- [ ] Image generation (optional, gated)
- [ ] Wake word (“ALLMIND” / “Hey ALLMIND”)
- [ ] Continuous conversation mode (less push-to-talk)
- [x] Better TTS (ElevenLabs neural voice / custom voice_id)
- [ ] Whisper / cloud STT fallback when Web Speech fails

## Phase 3 — Productivity connectors

- [ ] Calendar read/write (Google / ICS)
- [ ] Email draft + send-with-confirm
- [ ] Notes vault (Markdown folder / Obsidian-style)
- [ ] Browser tab / bookmark helpers (extension)
- [ ] GitHub issues / PRs via API
- [ ] Files: read local project notes with permission

## Phase 4 — Agentic workflows

- [ ] Multi-step plans with pilot approval gates
- [ ] Skill/plugin registry (enable/disable tools)
- [ ] MCP client (connect external tool servers)
- [ ] Background “heartbeat” jobs (research, watch, remind)
- [ ] Interruption budget / quiet hours for proactive pings
- [ ] Cross-channel handoff (“continue on Telegram”)

## Phase 5 — Advanced / optional

- [ ] Screen-aware context (screenshot OCR) — desktop companion
- [ ] Smart-home / Home Assistant via MCP
- [ ] Local model path (Ollama) for offline sorties
- [ ] Multi-agent roles (Handler / Operator / Analyst)
- [ ] Knowledge graph memory visualization
- [ ] Mobile PWA install of HUD

## Design rules (keep)

1. **HUD-first UX** — every capability surfaces as ALLMIND log / panel / voice, not a generic chat clone.
2. **Permission gates** — anything that sends, spends, or deletes asks Raven first.
3. **Low-signal path** — Telegram stays a first-class channel, not an afterthought.
4. **Shared brain** — one memory + tool core; many surfaces.
