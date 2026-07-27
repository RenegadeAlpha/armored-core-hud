import { useEffect, useState } from 'react'

export type Telemetry = {
  ap: number
  en: number
  acs: number
  heat: number
  velocity: number
  altitude: number
  bearing: number
  lockOn: boolean
  boostReady: boolean
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function drift(current: number, target: number, amount: number) {
  return current + (target - current) * amount
}

export function useTelemetry(active: boolean) {
  const [data, setData] = useState<Telemetry>({
    ap: 8740,
    en: 3120,
    acs: 18,
    heat: 34,
    velocity: 0,
    altitude: 142,
    bearing: 218,
    lockOn: false,
    boostReady: true,
  })

  useEffect(() => {
    if (!active) return

    let apTarget = 8740
    let enTarget = 3200
    let raf = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      if (Math.random() < 0.02) apTarget = clamp(apTarget + (Math.random() - 0.55) * 120, 6200, 9200)
      if (Math.random() < 0.08) enTarget = clamp(enTarget + (Math.random() - 0.45) * 280, 800, 4200)

      setData((prev) => {
        const en = drift(prev.en, enTarget, 0.08)
        const boosting = en < prev.en - 40
        return {
          ap: Math.round(drift(prev.ap, apTarget, 0.06)),
          en: Math.round(en),
          acs: clamp(
            Math.round(drift(prev.acs, boosting ? 55 + Math.random() * 30 : 8 + Math.random() * 20, 0.12)),
            0,
            100,
          ),
          heat: clamp(
            Math.round(drift(prev.heat, boosting ? 60 + Math.random() * 25 : 28 + Math.random() * 12, 0.1)),
            0,
            100,
          ),
          velocity: Math.round(
            drift(prev.velocity, boosting ? 180 + Math.random() * 90 : 40 + Math.random() * 50, 0.15),
          ),
          altitude: Math.round(
            clamp(prev.altitude + (Math.random() - 0.48) * 8 * dt * 60, 20, 480),
          ),
          bearing: Math.round((prev.bearing + (0.4 + Math.random()) * dt * 40) % 360),
          lockOn: Math.random() > 0.92 ? !prev.lockOn : prev.lockOn,
          boostReady: en > 1200,
        }
      })

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])

  return data
}

export const SYSTEM_LINES = [
  'Coral signature detected — sector R-07',
  'Generator output nominal',
  'ACS strain within tolerance',
  'Weapon bay sync: R-HAND / L-HAND online',
  'Assault boost capacitors charged',
  'Enemy AC ping — Arquebus frame class',
  'OS firmware ALLMIND.6.42 stable',
  'Repair kit inventory: 3 remaining',
  'Terrain scan complete — urban wreckage',
  'Missile lock warning neutralized',
  'EN recovery rate +12% after cool-down',
  'Handler channel encrypted',
]
