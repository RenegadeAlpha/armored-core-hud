import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'

type Props = {
  onCommand: (cmd: string) => void
  disabled?: boolean
  voiceSupported?: boolean
  listening?: boolean
  onToggleVoice?: () => void
  voiceError?: string | null
}

export function CommandBar({
  onCommand,
  disabled,
  voiceSupported,
  listening,
  onToggleVoice,
  voiceError,
}: Props) {
  const [value, setValue] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onCommand(trimmed)
    setValue('')
  }

  return (
    <motion.div
      className="command-wrap"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2, duration: 0.6 }}
    >
      <form className="command-bar" onSubmit={submit}>
        <label htmlFor="allmind-cmd" className="sr-only">
          Command ALLMIND
        </label>
        <span className="cmd-prompt">ALLMIND //</span>
        <input
          id="allmind-cmd"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="issue directive — or tap the mic and speak…"
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
        />
        {voiceSupported ? (
          <button
            type="button"
            className={`mic-btn ${listening ? 'listening' : ''}`}
            onClick={onToggleVoice}
            disabled={disabled}
            aria-pressed={listening}
            title={listening ? 'Stop listening' : 'Voice command'}
          >
            <span className="mic-icon" aria-hidden />
            {listening ? 'LISTENING' : 'VOICE'}
          </button>
        ) : null}
        <button type="submit" disabled={disabled || !value.trim()}>
          EXECUTE
        </button>
      </form>
      {voiceError ? <p className="voice-error">{voiceError}</p> : null}
      {listening ? <p className="voice-status">Neural mic open — speak your directive</p> : null}
    </motion.div>
  )
}
