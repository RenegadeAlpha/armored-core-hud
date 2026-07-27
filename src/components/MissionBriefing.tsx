import { motion } from 'framer-motion'
import { MISSIONS, type Mission } from '../data/missions'

export type { Mission }

type Props = {
  open: boolean
  onClose: () => void
  onAccept: (mission: Mission) => void
}

export function MissionBriefing({ open, onClose, onAccept }: Props) {
  if (!open) return null

  return (
    <motion.div
      className="briefing-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Mission briefing"
    >
      <div className="briefing-shell">
        <header className="briefing-top">
          <div>
            <p className="briefing-kicker">SORTIE PACKAGE // CLASSIFIED</p>
            <h2>MISSION BRIEFING</h2>
          </div>
          <button type="button" className="briefing-close" onClick={onClose}>
            CLOSE UPLINK
          </button>
        </header>

        <div className="briefing-grid">
          {MISSIONS.map((m, index) => (
            <motion.article
              key={m.id}
              className="briefing-card"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.12 }}
            >
              <div className="briefing-card-head">
                <span className="mission-id">{m.id}</span>
                <span className={`threat threat-${m.threat.replace('+', 'p')}`}>THREAT {m.threat}</span>
              </div>
              <h3>{m.codename}</h3>
              <p className="briefing-meta">
                {m.sector}
                <br />
                Contractor: {m.contractor}
              </p>
              <div className="briefing-objectives">
                <p>
                  <strong>PRIMARY</strong>
                  {m.primary}
                </p>
                <p>
                  <strong>SECONDARY</strong>
                  {m.secondary}
                </p>
              </div>
              <ul className="briefing-intel">
                {m.intel.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <footer className="briefing-card-foot">
                <span>{m.reward}</span>
                <button type="button" onClick={() => onAccept(m)}>
                  ACCEPT SORTIE
                </button>
              </footer>
            </motion.article>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
