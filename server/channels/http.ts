import cors from 'cors'
import express from 'express'
import { config } from '../config.js'
import { runAgent } from '../agent/brain.js'
import { dueTasks, listMemories, listTasks } from '../db.js'
import { publicSettings, saveSettings, type AppSettings } from '../settings.js'
import { streamSpeech, ttsReady } from '../tts/elevenlabs.js'

export function createHttpApp() {
  const app = express()
  app.use(
    cors({
      origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim()),
    }),
  )
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'ALLMIND',
      llm: Boolean(config.openaiApiKey),
      telegram: Boolean(config.telegramBotToken),
      tts: ttsReady(),
      model: config.openaiModel,
      ttsModel: config.elevenLabsModel,
    })
  })

  app.get('/api/settings', (_req, res) => {
    res.json(publicSettings())
  })

  app.post('/api/settings', (req, res) => {
    try {
      const body = (req.body ?? {}) as Partial<AppSettings>
      saveSettings(body)
      res.json({
        ok: true,
        settings: publicSettings(),
        note: body.telegramBotToken
          ? 'Telegram bot token changes apply on next agent restart.'
          : undefined,
      })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) })
    }
  })

  app.get('/api/state', (_req, res) => {
    res.json({
      tasks: listTasks('open'),
      due: dueTasks(),
      memories: listMemories(10),
    })
  })

  app.post('/api/tts', async (req, res) => {
    const text = String(req.body?.text ?? '').trim()
    if (!text) {
      res.status(400).json({ error: 'text required' })
      return
    }
    if (!ttsReady()) {
      res.status(503).json({
        error: 'ElevenLabs TTS not configured. Set ELEVENLABS_API_KEY in Settings or .env',
      })
      return
    }

    try {
      const stream = await streamSpeech(text)
      res.setHeader('Content-Type', 'audio/mpeg')
      res.setHeader('Cache-Control', 'no-store')
      stream.on('error', (err) => {
        console.error('[tts] stream error', err)
        if (!res.headersSent) res.status(500).json({ error: 'TTS stream fault' })
        else res.destroy(err)
      })
      stream.pipe(res)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      res.status(500).json({ error: message })
    }
  })

  app.post('/api/chat', async (req, res) => {
    const message = String(req.body?.message ?? '').trim()
    const channel = String(req.body?.channel ?? 'hud:raven').trim() || 'hud:raven'
    if (!message) {
      res.status(400).json({ error: 'message required' })
      return
    }

    const wantsStream = String(req.headers.accept || '').includes('text/event-stream') || req.query.stream === '1'

    if (!wantsStream) {
      try {
        const reply = await runAgent({ channel, userText: message })
        res.json({ reply })
      } catch (err) {
        const text = err instanceof Error ? err.message : String(err)
        res.status(500).json({ error: text })
      }
      return
    }

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()

    const send = (payload: unknown) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`)
    }

    try {
      const reply = await runAgent({
        channel,
        userText: message,
        onEvent: (event) => send(event),
      })
      send({ type: 'done', text: reply })
    } catch (err) {
      send({ type: 'error', text: err instanceof Error ? err.message : String(err) })
    } finally {
      res.end()
    }
  })

  return app
}
