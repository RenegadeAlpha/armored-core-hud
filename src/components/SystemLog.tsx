import { AnimatePresence, motion } from 'framer-motion'

export type LogEntry = { id: number; text: string; tone?: 'normal' | 'ember' | 'teal' }

type Props = { entries: LogEntry[] }

export function SystemLog({ entries }: Props) {
  return (
    <section className="panel log-panel" aria-label="System log">
      <header className="panel-head">
        <h2>ALLMIND COMMS</h2>
        <span className="panel-tag live">LIVE</span>
      </header>
      <div className="log-stream">
        <AnimatePresence initial={false}>
          {entries.map((e) => (
            <motion.p
              key={e.id}
              className={`log-line tone-${e.tone ?? 'normal'}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="log-prefix">»</span>
              {e.text}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </section>
  )
}
