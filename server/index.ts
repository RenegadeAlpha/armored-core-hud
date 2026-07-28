import { config } from './config.js'
import { createHttpApp } from './channels/http.js'
import { startTelegramBot } from './channels/telegram.js'
import './db.js'
import './settings.js'

const app = createHttpApp()

app.listen(config.port, config.host, () => {
  console.log(`[allmind] HTTP neural uplink on http://${config.host}:${config.port}`)
  if (!config.openaiApiKey) {
    console.warn('[allmind] LLM key missing — open HUD Settings or set OPENAI_API_KEY')
  }
  if (!config.elevenLabsApiKey) {
    console.warn('[allmind] ELEVENLABS_API_KEY missing — HUD/Telegram will use Web Speech / text only')
  } else {
    console.log(`[allmind] ElevenLabs TTS ready · voice ${config.elevenLabsVoiceId} · ${config.elevenLabsModel}`)
  }
  startTelegramBot()
})
