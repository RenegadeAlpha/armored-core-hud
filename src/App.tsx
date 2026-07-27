import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CommandBar } from './components/CommandBar'
import { CoreOrb } from './components/CoreOrb'
import { FrameSchematic } from './components/FrameSchematic'
import { MissionBriefing, type Mission } from './components/MissionBriefing'
import { SettingsPanel } from './components/SettingsPanel'
import { SystemLog, type LogEntry } from './components/SystemLog'
import { StatusPanel } from './components/StatusPanel'
import { TacticalRadar } from './components/TacticalRadar'
import { WeaponPanel } from './components/WeaponPanel'
import { useAllmindAgent } from './hooks/useAllmindAgent'
import { useTelemetry } from './hooks/useTelemetry'
import { speakAllmind, refreshAllmindVoiceLink, useVoiceCommand } from './hooks/useVoiceCommand'
import './App.css'

const ACViewer3D = lazy(() =>
  import('./components/ACViewer3D').then((m) => ({ default: m.ACViewer3D })),
)

type Mode = 'hud' | 'briefing' | 'assembly'

function localUiRoute(cmd: string): { text: string; tone: LogEntry['tone']; mode: Mode } | null {
  const q = cmd.toLowerCase()
  if (/\b(assembly|viewer|3d|frame bay)\b/.test(q)) {
    return { text: 'Opening assembly bay.', tone: 'teal', mode: 'assembly' }
  }
  if (/\b(brief|mission|objective|sortie package)\b/.test(q)) {
    return { text: 'Uplinking sortie packages.', tone: 'ember', mode: 'briefing' }
  }
  return null
}

export default function App() {
  const [booted, setBooted] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [clock, setClock] = useState('')
  const [mode, setMode] = useState<Mode>('hud')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [activeMission, setActiveMission] = useState<Mission | null>(null)
  const [log, setLog] = useState<LogEntry[]>([
    { id: 1, text: 'Neural link established — pilot confirmed', tone: 'teal' },
    { id: 2, text: 'ALLMIND combat OS online', tone: 'ember' },
    { id: 3, text: 'LLM uplink + Telegram low-signal channel ready', tone: 'normal' },
  ])
  const telemetry = useTelemetry(booted)
  const { ask, busy, online, checkHealth } = useAllmindAgent()

  useEffect(() => {
    const t = window.setTimeout(() => setBooted(true), 1600)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    void checkHealth()
    const id = window.setInterval(() => void checkHealth(), 20000)
    return () => clearInterval(id)
  }, [checkHealth])

  useEffect(() => {
    const update = () => {
      const d = new Date()
      setClock(
        d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      )
    }
    update()
    const id = window.setInterval(update, 1000)
    return () => clearInterval(id)
  }, [])

  const pushLog = useCallback((text: string, tone: LogEntry['tone'] = 'normal') => {
    setLog((prev) => [...prev.slice(-10), { id: Date.now() + Math.random(), text, tone }])
  }, [])

  const onCommand = useCallback(
    async (cmd: string) => {
      pushLog(`PILOT › ${cmd}`, 'teal')
      setSpeaking(true)

      const local = localUiRoute(cmd)
      if (local) {
        pushLog(`ALLMIND › ${local.text}`, local.tone)
        speakAllmind(local.text)
        setMode(local.mode)
        setSpeaking(false)
        return
      }

      try {
        const reply = await ask(cmd, (event) => {
          if (event.type === 'status') pushLog(`SYS › ${event.text}`, 'normal')
          if (event.type === 'tool') pushLog(`TOOL › ${event.name}`, 'ember')
          if (event.type === 'tool_result') pushLog(`RESULT › ${event.summary}`, 'teal')
        })
        pushLog(`ALLMIND › ${reply}`, 'ember')
        speakAllmind(reply)
      } catch (err) {
        const text = err instanceof Error ? err.message : String(err)
        pushLog(`ALLMIND › Uplink fault: ${text}`, 'ember')
        speakAllmind('Uplink fault. Check the neural server configuration.')
      } finally {
        setSpeaking(false)
      }
    },
    [ask, pushLog],
  )

  const voice = useVoiceCommand(onCommand)

  const onAcceptMission = (mission: Mission) => {
    setActiveMission(mission)
    setMode('hud')
    pushLog(`SORTIE ACCEPTED › ${mission.codename}`, 'ember')
    speakAllmind(`Sortie accepted. ${mission.codename}. ${mission.primary}`)
    void ask(
      `Pilot accepted sortie ${mission.codename} in ${mission.sector}. Primary: ${mission.primary}. Remember this as the active mission.`,
    )
  }

  const linkLabel = online === null ? 'LINK CHECK…' : online ? 'LLM ONLINE' : 'LLM OFFLINE'

  return (
    <div className="hud-root">
      <div className="hud-atmosphere" />
      <div className="hud-grid" />
      <div className="hud-vignette" />
      <div className="scanlines" />

      <AnimatePresence>
        {!booted && (
          <motion.div
            className="boot-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0.4] }}
              transition={{ duration: 1.4 }}
            >
              INITIALIZING ALLMIND…
            </motion.p>
            <motion.div
              className="boot-bar"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.3, ease: 'easeInOut' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <header className="top-bar">
        <div className="brand-block">
          <p className="brand">ALLMIND</p>
          <p className="brand-sub">NEURAL COMBAT INTERFACE · ARMORED CORE</p>
        </div>
        <nav className="mode-nav" aria-label="Interface modes">
          <button type="button" className={mode === 'hud' ? 'active' : ''} onClick={() => setMode('hud')}>
            HUD
          </button>
          <button
            type="button"
            className={mode === 'briefing' ? 'active' : ''}
            onClick={() => setMode('briefing')}
          >
            BRIEFING
          </button>
          <button
            type="button"
            className={mode === 'assembly' ? 'active' : ''}
            onClick={() => setMode('assembly')}
          >
            ASSEMBLY
          </button>
        </nav>
        <div className="top-meta">
          <span>{activeMission ? activeMission.codename : 'SORTIE STANDBY'}</span>
          <span className="sep" />
          <span>{clock}</span>
          <span className="sep" />
          <span className={online ? 'online' : 'offline'}>{linkLabel}</span>
          <button
            type="button"
            className={`settings-gear ${settingsOpen ? 'active' : ''}`}
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            title="Settings"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path
                fill="currentColor"
                d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 14.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L3.71 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.6.22l2.39-.96c.5.4 1.05.72 1.63.94l.36 2.54c.05.24.25.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.23.1.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7Z"
              />
            </svg>
          </button>
        </div>
      </header>

      <main className={`hud-layout ${booted ? 'is-live' : ''}`}>
        <aside className="col col-left">
          <StatusPanel data={telemetry} />
          <WeaponPanel />
        </aside>

        <section className="col col-center">
          <div className="center-stage">
            <CoreOrb speaking={speaking || voice.listening || busy} intensity={telemetry.en / 42} />
            <FrameSchematic />
            <div className="center-copy">
              <h1>RAVEN</h1>
              <p>
                {busy
                  ? 'ALLMIND processing directive…'
                  : activeMission
                    ? `Active: ${activeMission.codename} — ${activeMission.sector}`
                    : 'Ask anything. Low signal? Use Telegram.'}
              </p>
            </div>
          </div>
          <CommandBar
            onCommand={onCommand}
            disabled={!booted || busy}
            voiceSupported={voice.supported}
            listening={voice.listening}
            onToggleVoice={voice.toggle}
            voiceError={voice.error}
          />
        </section>

        <aside className="col col-right">
          <TacticalRadar data={telemetry} />
          <SystemLog entries={log} />
        </aside>
      </main>

      <footer className="bottom-bar">
        <span>FCS: VER. 3.1.9</span>
        <span>GENERATOR: DOH-N-1211</span>
        <span>OS: ALLMIND.AGENT</span>
        <span>TG: LOW-SIGNAL CHANNEL</span>
      </footer>

      <AnimatePresence>
        {mode === 'briefing' ? (
          <MissionBriefing open onClose={() => setMode('hud')} onAccept={onAcceptMission} />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {settingsOpen ? (
          <SettingsPanel
            open
            onClose={() => setSettingsOpen(false)}
            onSaved={() => {
              void checkHealth()
              void refreshAllmindVoiceLink()
              pushLog('SYS › Uplink credentials updated via Settings', 'teal')
            }}
          />
        ) : null}
      </AnimatePresence>

      {mode === 'assembly' ? (
        <Suspense
          fallback={
            <div className="viewer-overlay">
              <p className="boot-screen" style={{ position: 'relative', background: 'transparent' }}>
                LOADING ASSEMBLY BAY…
              </p>
            </div>
          }
        >
          <ACViewer3D open onClose={() => setMode('hud')} boosting={telemetry.boostReady && speaking} />
        </Suspense>
      ) : null}
    </div>
  )
}
