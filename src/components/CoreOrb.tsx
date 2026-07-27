import { motion } from 'framer-motion'

type Props = {
  speaking: boolean
  intensity: number
}

export function CoreOrb({ speaking, intensity }: Props) {
  return (
    <div className="core-orb" aria-hidden>
      <motion.div
        className="core-ring ring-outer"
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="core-ring ring-mid"
        animate={{ rotate: -360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="core-ring ring-inner"
        animate={{ rotate: 360 }}
        transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="core-pulse"
        animate={{
          scale: speaking ? [1, 1.18, 1] : [1, 1.06, 1],
          opacity: speaking ? [0.35, 0.7, 0.35] : [0.2, 0.4, 0.2],
        }}
        transition={{ duration: speaking ? 0.7 : 2.4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="core-nucleus"
        animate={{
          boxShadow: speaking
            ? [
                '0 0 30px rgba(232,93,42,0.55), 0 0 80px rgba(61,154,143,0.25)',
                '0 0 55px rgba(232,93,42,0.85), 0 0 120px rgba(61,154,143,0.4)',
                '0 0 30px rgba(232,93,42,0.55), 0 0 80px rgba(61,154,143,0.25)',
              ]
            : [
                '0 0 22px rgba(232,93,42,0.4), 0 0 60px rgba(61,154,143,0.2)',
                '0 0 36px rgba(232,93,42,0.55), 0 0 90px rgba(61,154,143,0.28)',
                '0 0 22px rgba(232,93,42,0.4), 0 0 60px rgba(61,154,143,0.2)',
              ],
        }}
        transition={{ duration: speaking ? 0.6 : 3, repeat: Infinity }}
      >
        <span className="core-glyph">{Math.round(intensity)}</span>
      </motion.div>
      <div className="core-ticks" />
    </div>
  )
}
