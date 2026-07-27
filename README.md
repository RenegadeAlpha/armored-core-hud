# ALLMIND — Armored Core Neural Interface

A Jarvis-style combat HUD themed around *Armored Core* (Rubicon / ALLMIND aesthetic).

## Run

```bash
npm install
npm run dev
```

## Features

- Boot sequence into a full-screen neural combat interface
- Live AP / EN / ACS / heat telemetry
- Weapon bay readout and tactical radar sweep
- Central ALLMIND core with AC frame schematic
- **Voice commands** (Web Speech API) + ALLMIND spoken replies
- **Mission briefing** screen with accept-sortie flow
- **3D assembly bay** (orbit / zoom Melander-line AC)
- Command bar — try `status`, `weapons`, `scan`, `boost`, `coral`, `mission`, `assembly`

### Modes

Use the top nav or voice/text:

| Mode | How |
|------|-----|
| HUD | Default combat interface |
| BRIEFING | Sortie packages (or say “mission”) |
| ASSEMBLY | 3D frame viewer (or say “assembly”) |

## Stack

Vite · React · TypeScript · Framer Motion · Three.js / React Three Fiber
