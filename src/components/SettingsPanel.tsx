import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'

const API_BASE = import.meta.env.VITE_ALLMIND_API ?? ''

type ProviderMeta = {
  id: string
  label: string
  baseUrl: string
  defaultModel: string
  hint: string
}

type PublicSettings = {
  llmProvider: string
  openaiApiKeySet: boolean
  openaiApiKeyMasked: string
  openaiBaseUrl: string
  openaiModel: string
  elevenLabsApiKeySet: boolean
  elevenLabsApiKeyMasked: string
  elevenLabsVoiceId: string
  elevenLabsModel: string
  telegramBotTokenSet: boolean
  telegramBotTokenMasked: string
  telegramAllowedUserIds: string
  telegramVoiceReplies: boolean
  providers: ProviderMeta[]
  status: { llm: boolean; tts: boolean; telegram: boolean }
}

type Section = 'llm' | 'tts' | 'telegram'

type Props = {
  open: boolean
  onClose: () => void
  onSaved?: () => void
}

export function SettingsPanel({ open, onClose, onSaved }: Props) {
  const [section, setSection] = useState<Section>('llm')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [meta, setMeta] = useState<PublicSettings | null>(null)

  const [llmProvider, setLlmProvider] = useState('openai')
  const [openaiApiKey, setOpenaiApiKey] = useState('')
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState('')
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini')
  const [elevenLabsApiKey, setElevenLabsApiKey] = useState('')
  const [elevenLabsVoiceId, setElevenLabsVoiceId] = useState('')
  const [elevenLabsModel, setElevenLabsModel] = useState('eleven_flash_v2_5')
  const [telegramBotToken, setTelegramBotToken] = useState('')
  const [telegramAllowedUserIds, setTelegramAllowedUserIds] = useState('')
  const [telegramVoiceReplies, setTelegramVoiceReplies] = useState(true)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      setNote(null)
      try {
        const res = await fetch(`${API_BASE}/api/settings`)
        if (!res.ok) throw new Error(`Settings uplink failed (${res.status})`)
        const data = (await res.json()) as PublicSettings
        if (cancelled) return
        setMeta(data)
        setLlmProvider(data.llmProvider)
        setOpenaiApiKey('')
        setOpenaiBaseUrl(data.openaiBaseUrl)
        setOpenaiModel(data.openaiModel)
        setElevenLabsApiKey('')
        setElevenLabsVoiceId(data.elevenLabsVoiceId)
        setElevenLabsModel(data.elevenLabsModel)
        setTelegramBotToken('')
        setTelegramAllowedUserIds(data.telegramAllowedUserIds)
        setTelegramVoiceReplies(data.telegramVoiceReplies)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open])

  const activeProvider = useMemo(
    () => meta?.providers.find((p) => p.id === llmProvider),
    [meta, llmProvider],
  )

  const onProviderChange = (id: string) => {
    setLlmProvider(id)
    const p = meta?.providers.find((x) => x.id === id)
    if (!p) return
    if (id !== 'custom' && id !== 'openai') setOpenaiBaseUrl(p.baseUrl)
    if (id === 'openai') setOpenaiBaseUrl('')
    setOpenaiModel(p.defaultModel)
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    setNote(null)
    try {
      const payload: Record<string, unknown> = {
        llmProvider,
        openaiBaseUrl,
        openaiModel,
        elevenLabsVoiceId,
        elevenLabsModel,
        telegramAllowedUserIds,
        telegramVoiceReplies,
      }
      if (openaiApiKey.trim()) payload.openaiApiKey = openaiApiKey.trim()
      if (elevenLabsApiKey.trim()) payload.elevenLabsApiKey = elevenLabsApiKey.trim()
      if (telegramBotToken.trim()) payload.telegramBotToken = telegramBotToken.trim()

      const res = await fetch(`${API_BASE}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as {
        ok?: boolean
        error?: string
        note?: string
        settings?: PublicSettings
      }
      if (!res.ok) throw new Error(data.error || `Save failed (${res.status})`)
      if (data.settings) setMeta(data.settings)
      setOpenaiApiKey('')
      setElevenLabsApiKey('')
      setTelegramBotToken('')
      setNote(data.note || 'Uplink credentials stored. LLM/TTS apply immediately.')
      onSaved?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <motion.div
      className="settings-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="ALLMIND settings"
    >
      <div className="settings-shell">
        <header className="settings-top">
          <div>
            <p className="briefing-kicker">SYSTEM CONFIG // LOCAL ONLY</p>
            <h2>SETTINGS</h2>
          </div>
          <button type="button" className="briefing-close" onClick={onClose}>
            CLOSE
          </button>
        </header>

        <div className="settings-body">
          <nav className="settings-nav" aria-label="Settings sections">
            {(
              [
                ['llm', 'LLM PROVIDERS'],
                ['tts', 'VOICE / TTS'],
                ['telegram', 'TELEGRAM'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={section === id ? 'active' : ''}
                onClick={() => setSection(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="settings-panel">
            {loading ? (
              <p className="settings-status">Loading configuration…</p>
            ) : (
              <>
                {section === 'llm' && (
                  <div className="settings-section">
                    <h3>Cloud LLM uplink</h3>
                    <p className="settings-hint">
                      Keys are stored on your local agent (`data/settings.json`), never shown in full
                      again. OpenAI-compatible providers work best with ALLMIND tools.
                    </p>
                    <label>
                      Provider
                      <select value={llmProvider} onChange={(e) => onProviderChange(e.target.value)}>
                        {(meta?.providers ?? []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {activeProvider ? <p className="settings-hint">{activeProvider.hint}</p> : null}
                    <label>
                      API key {meta?.openaiApiKeySet ? `(set: ${meta.openaiApiKeyMasked})` : '(not set)'}
                      <input
                        type="password"
                        value={openaiApiKey}
                        onChange={(e) => setOpenaiApiKey(e.target.value)}
                        placeholder={meta?.openaiApiKeySet ? 'Leave blank to keep current key' : 'Paste API key'}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      Base URL
                      <input
                        value={openaiBaseUrl}
                        onChange={(e) => setOpenaiBaseUrl(e.target.value)}
                        placeholder="Leave blank for OpenAI default"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      Model
                      <input
                        value={openaiModel}
                        onChange={(e) => setOpenaiModel(e.target.value)}
                        placeholder="gpt-4o-mini"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                  </div>
                )}

                {section === 'tts' && (
                  <div className="settings-section">
                    <h3>ElevenLabs neural voice</h3>
                    <p className="settings-hint">
                      Custom ALLMIND voice for HUD playback and Telegram voice notes. Prefer Voice Design
                      in the ElevenLabs dashboard, then paste the voice id.
                    </p>
                    <label>
                      API key{' '}
                      {meta?.elevenLabsApiKeySet ? `(set: ${meta.elevenLabsApiKeyMasked})` : '(not set)'}
                      <input
                        type="password"
                        value={elevenLabsApiKey}
                        onChange={(e) => setElevenLabsApiKey(e.target.value)}
                        placeholder={
                          meta?.elevenLabsApiKeySet ? 'Leave blank to keep current key' : 'Paste ElevenLabs key'
                        }
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      Voice ID
                      <input
                        value={elevenLabsVoiceId}
                        onChange={(e) => setElevenLabsVoiceId(e.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      Model
                      <input
                        value={elevenLabsModel}
                        onChange={(e) => setElevenLabsModel(e.target.value)}
                        placeholder="eleven_flash_v2_5"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                  </div>
                )}

                {section === 'telegram' && (
                  <div className="settings-section">
                    <h3>Low-signal Telegram channel</h3>
                    <p className="settings-hint">
                      Create a bot with @BotFather. Token changes require restarting `npm run agent` /
                      `npm run dev`.
                    </p>
                    <label>
                      Bot token{' '}
                      {meta?.telegramBotTokenSet ? `(set: ${meta.telegramBotTokenMasked})` : '(not set)'}
                      <input
                        type="password"
                        value={telegramBotToken}
                        onChange={(e) => setTelegramBotToken(e.target.value)}
                        placeholder={
                          meta?.telegramBotTokenSet ? 'Leave blank to keep current token' : '123456:ABC…'
                        }
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      Allowed user IDs (comma-separated)
                      <input
                        value={telegramAllowedUserIds}
                        onChange={(e) => setTelegramAllowedUserIds(e.target.value)}
                        placeholder="From @userinfobot"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label className="settings-check">
                      <input
                        type="checkbox"
                        checked={telegramVoiceReplies}
                        onChange={(e) => setTelegramVoiceReplies(e.target.checked)}
                      />
                      Send ALLMIND voice notes after text replies
                    </label>
                  </div>
                )}

                <div className="settings-status-row">
                  <span className={meta?.status.llm ? 'on' : 'off'}>LLM {meta?.status.llm ? 'ONLINE' : 'OFFLINE'}</span>
                  <span className={meta?.status.tts ? 'on' : 'off'}>TTS {meta?.status.tts ? 'ONLINE' : 'OFFLINE'}</span>
                  <span className={meta?.status.telegram ? 'on' : 'off'}>
                    TG {meta?.status.telegram ? 'ARMED' : 'OFFLINE'}
                  </span>
                </div>

                {error ? <p className="settings-error">{error}</p> : null}
                {note ? <p className="settings-ok">{note}</p> : null}

                <div className="settings-actions">
                  <button type="button" className="settings-save" onClick={() => void save()} disabled={saving}>
                    {saving ? 'WRITING…' : 'SAVE UPLINK'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
