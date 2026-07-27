import { motion } from 'framer-motion'
import type { Telemetry } from '../hooks/useTelemetry'

type Props = { data: Telemetry }

export function TacticalRadar({ data }: Props) {
  return (
    <section className="panel radar-panel" aria-label="Tactical radar">
      <header className="panel-head">
        <h2>TACTICAL SCAN</h2>
        <span className="panel-tag">BRG {String(data.bearing).padStart(3, '0')}°</span>
      </header>
      <div className="radar-stage">
        <div className="radar-grid" />
        <motion.div
          className="radar-sweep"
          animate={{ rotate: 360 }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
        />
        <span className="blip b1" />
        <span className="blip b2" />
        <span className={`blip b3 ${data.lockOn ? 'locked' : ''}`} />
        <span className="radar-cross" />
        <div className="radar-readouts">
          <div>
            <em>VEL</em>
            <strong>{data.velocity}</strong>
            <span>km/h</span>
          </div>
          <div>
            <em>ALT</em>
            <strong>{data.altitude}</strong>
            <span>m</span>
          </div>
        </div>
      </div>
    </section>
  )
}
