import cors from 'cors'
import express from 'express'
import { config } from '../config.js'
import { runAgent } from '../agent/brain.js'
import { dueTasks, listMemories, listTasks } from '../db.js'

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
      model: config.openaiModel,
    })
  })

  app.get('/api/state', (_req, res) => {
    res.json({
      tasks: listTasks('open'),
      due: dueTasks(),
      memories: listMemories(10),
    })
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
