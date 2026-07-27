import { config } from './config.js'
import { createHttpApp } from './channels/http.js'
import { startTelegramBot } from './channels/telegram.js'
import './db.js'

const app = createHttpApp()

app.listen(config.port, config.host, () => {
  console.log(`[allmind] HTTP neural uplink on http://${config.host}:${config.port}`)
  if (!config.openaiApiKey) {
    console.warn('[allmind] OPENAI_API_KEY missing — chat will fail until configured')
  }
  startTelegramBot()
})
