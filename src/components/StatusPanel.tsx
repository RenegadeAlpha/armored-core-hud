import type { Telemetry } from '../hooks/useTelemetry'

type Props = { data: Telemetry }

function Meter({
  label,
  value,
  max,
  unit,
  tone = 'teal',
}: {
  label: string
  value: number
  max: number
  unit?: string
  tone?: 'teal' | 'ember' | 'warn' | 'crit'
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`meter tone-${tone}`}>
      <div className="meter-head">
        <span>{label}</span>
        <span className="meter-val">
          {value.toLocaleString()}
          {unit ? <em>{unit}</em> : null}
        </span>
      </div>
      <div className="meter-track">
        <div className="meter-fill" style={{ width: `${pct}%` }} />
        <div className="meter-segments" />
      </div>
    </div>
  )
}

export function StatusPanel({ data }: Props) {
  const acsTone = data.acs > 70 ? 'crit' : data.acs > 40 ? 'warn' : 'teal'
  const heatTone = data.heat > 75 ? 'crit' : data.heat > 50 ? 'warn' : 'ember'

  return (
    <section className="panel status-panel" aria-label="AC integrity">
      <header className="panel-head">
        <h2>FRAME INTEGRITY</h2>
        <span className="panel-tag">AC-621 // RAVEN</span>
      </header>
      <Meter label="AP" value={data.ap} max={10000} tone="ember" />
      <Meter label="EN" value={data.en} max={4200} tone="teal" />
      <Meter label="ACS STRAIN" value={data.acs} max={100} unit="%" tone={acsTone} />
      <Meter label="HEAT" value={data.heat} max={100} unit="%" tone={heatTone} />
      <div className="status-flags">
        <span className={data.boostReady ? 'flag on' : 'flag'}>ASSAULT BOOST</span>
        <span className={data.lockOn ? 'flag warn on' : 'flag'}>WEAPON LOCK</span>
      </div>
    </section>
  )
}
