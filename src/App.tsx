import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CommandBar } from './components/CommandBar'
import { CoreOrb } from './components/CoreOrb'
import { FrameSchematic } from './components/FrameSchematic'
import { MissionBriefing, type Mission } from './components/MissionBriefing'
import { SystemLog, type LogEntry } from './components/SystemLog'
import { StatusPanel } from './components/StatusPanel'
import { TacticalRadar } from './components/TacticalRadar'
import { WeaponPanel } from './components/WeaponPanel'
import { SYSTEM_LINES, useTelemetry } from './hooks/useTelemetry'
import { speakAllmind, useVoiceCommand } from './hooks/useVoiceCommand'
import './App.css'

const ACViewer3D = lazy(() =>
  import('./components/ACViewer3D').then((m) => ({ default: m.ACViewer3D })),
)

type Mode = 'hud' | 'briefing' | 'assembly'

function respondToCommand(cmd: string): { text: string; tone: LogEntry['tone']; mode?: Mode } {
  const q = cmd.toLowerCase()
  if (q.includes('status') || q.includes('ap') || q.includes('integrity')) {
    return { text: 'Frame integrity within combat parameters. Generator stable. Continue sortie.', tone: 'teal' }
  }
  if (q.includes('weapon') || q.includes('ammo') || q.includes('arm')) {
    return { text: 'Weapon bays synchronized. HU-BEN cyclic rate optimal. Songbirds primed.', tone: 'ember' }
  }
  if (q.includes('scan') || q.includes('radar') || q.includes('target')) {
    return { text: 'Tactical sweep active. Hostile AC signature — Arquebus design. Engage at will.', tone: 'ember' }
  }
  if (q.includes('boost') || q.includes('assault') || q.includes('en')) {
    return { text: 'Assault boost capacitors charged. EN recovery profile: aggressive.', tone: 'teal' }
  }
  if (q.includes('coral') || q.includes('rubicon')) {
    return { text: 'Coral density rising. ALLMIND advises caution — neural feedback risk elevated.', tone: 'ember' }
  }
  if (q.includes('assembly') || q.includes('viewer') || q.includes('frame') || q.includes('3d')) {
    return { text: 'Opening assembly bay. Inspect your Armored Core.', tone: 'teal', mode: 'assembly' }
  }
  if (q.includes('brief') || q.includes('mission') || q.includes('objective') || q.includes('sortie')) {
    return { text: 'Uplinking sortie packages. Review briefing and accept when ready.', tone: 'ember', mode: 'briefing' }
  }
  if (q.includes('help') || q.includes('command')) {
    return {
      text: 'Directives: status · weapons · scan · boost · coral · mission · assembly · voice',
      tone: 'normal',
    }
  }
  return { text: `Acknowledged: “${cmd}”. Processing through neural combat mesh…`, tone: 'normal' }
}

export default function App() {
  const [booted, setBooted] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [clock, setClock] = useState('')
  const [mode, setMode] = useState<Mode>('hud')
  const [activeMission, setActiveMission] = useState<Mission | null>(null)
  const [log, setLog] = useState<LogEntry[]>([
    { id: 1, text: 'Neural link established — pilot confirmed', tone: 'teal' },
    { id: 2, text: 'ALLMIND combat OS online', tone: 'ember' },
    { id: 3, text: 'Voice uplink armed — tap VOICE or speak a directive', tone: 'normal' },
  ])
  const telemetry = useTelemetry(booted)

  useEffect(() => {
    const t = window.setTimeout(() => setBooted(true), 1600)
    return () => clearTimeout(t)
  }, [])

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

  useEffect(() => {
    if (!booted) return
    let i = 0
    const id = window.setInterval(() => {
      const text = SYSTEM_LINES[i % SYSTEM_LINES.length]
      i += 1
      setLog((prev) => {
        const next: LogEntry = {
          id: Date.now(),
          text,
          tone: text.toLowerCase().includes('coral') || text.toLowerCase().includes('enemy') ? 'ember' : 'normal',
        }
        return [...prev.slice(-7), next]
      })
    }, 4200)
    return () => clearInterval(id)
  }, [booted])

  const pushLog = useCallback((text: string, tone: LogEntry['tone'] = 'normal') => {
    setLog((prev) => [...prev.slice(-7), { id: Date.now(), text, tone }])
  }, [])

  const onCommand = useCallback(
    (cmd: string) => {
      pushLog(`PILOT › ${cmd}`, 'teal')
      setSpeaking(true)
      window.setTimeout(() => {
        const res = respondToCommand(cmd)
        pushLog(`ALLMIND › ${res.text}`, res.tone)
        speakAllmind(res.text)
        if (res.mode) setMode(res.mode)
        setSpeaking(false)
      }, 700 + Math.random() * 500)
    },
    [pushLog],
  )

  const voice = useVoiceCommand(onCommand)

  const onAcceptMission = (mission: Mission) => {
    setActiveMission(mission)
    setMode('hud')
    pushLog(`SORTIE ACCEPTED › ${mission.codename}`, 'ember')
    speakAllmind(`Sortie accepted. ${mission.codename}. ${mission.primary}`)
  }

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
          <span className="online">LINK STABLE</span>
        </div>
      </header>

      <main className={`hud-layout ${booted ? 'is-live' : ''}`}>
        <aside className="col col-left">
          <StatusPanel data={telemetry} />
          <WeaponPanel />
        </aside>

        <section className="col col-center">
          <div className="center-stage">
            <CoreOrb speaking={speaking || voice.listening} intensity={telemetry.en / 42} />
            <FrameSchematic />
            <div className="center-copy">
              <h1>RAVEN</h1>
              <p>
                {activeMission
                  ? `Active: ${activeMission.codename} — ${activeMission.sector}`
                  : 'Pilot uplink active. Speak or type a directive.'}
              </p>
            </div>
          </div>
          <CommandBar
            onCommand={onCommand}
            disabled={!booted}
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
        <span>OS: ALLMIND.6.42</span>
        <span>CORAL WATCH: AMBER</span>
      </footer>

      <AnimatePresence>
        {mode === 'briefing' ? (
          <MissionBriefing
            open
            onClose={() => setMode('hud')}
            onAccept={onAcceptMission}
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
