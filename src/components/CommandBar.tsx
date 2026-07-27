import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'

type Props = {
  onCommand: (cmd: string) => void
  disabled?: boolean
}

export function CommandBar({ onCommand, disabled }: Props) {
  const [value, setValue] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onCommand(trimmed)
    setValue('')
  }

  return (
    <motion.form
      className="command-bar"
      onSubmit={submit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2, duration: 0.6 }}
    >
      <label htmlFor="allmind-cmd" className="sr-only">
        Command ALLMIND
      </label>
      <span className="cmd-prompt">ALLMIND //</span>
      <input
        id="allmind-cmd"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="issue directive — status, weapons, scan, boost…"
        disabled={disabled}
        autoComplete="off"
        spellCheck={false}
      />
      <button type="submit" disabled={disabled || !value.trim()}>
        EXECUTE
      </button>
    </motion.form>
  )
}
