import 'dotenv/config'

function env(name: string, fallback = '') {
  return process.env[name]?.trim() || fallback
}

function envBool(name: string, fallback: boolean) {
  const raw = process.env[name]
  if (raw === undefined || raw.trim() === '') return fallback
  return /^(1|true|yes|on)$/i.test(raw.trim())
}

export const config = {
  port: Number(env('PORT', '8787')),
  host: env('HOST', '0.0.0.0'),
  corsOrigin: env('CORS_ORIGIN', 'http://localhost:5173'),
  openaiApiKey: env('OPENAI_API_KEY'),
  openaiBaseUrl: env('OPENAI_BASE_URL') || undefined,
  openaiModel: env('OPENAI_MODEL', 'gpt-4o-mini'),
  telegramBotToken: env('TELEGRAM_BOT_TOKEN'),
  telegramAllowedUserIds: env('TELEGRAM_ALLOWED_USER_IDS')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => !Number.isNaN(n)),
  telegramVoiceReplies: envBool('TELEGRAM_VOICE_REPLIES', true),
  elevenLabsApiKey: env('ELEVENLABS_API_KEY'),
  elevenLabsVoiceId: env('ELEVENLABS_VOICE_ID', 'pNInz6obpgDQGcFmaJgB'),
  elevenLabsModel: env('ELEVENLABS_MODEL', 'eleven_flash_v2_5'),
  dataDir: env('DATA_DIR', './data'),
}

export function isTtsConfigured() {
  return Boolean(config.elevenLabsApiKey && config.elevenLabsVoiceId)
}

export function assertLlmConfigured() {
  if (!config.openaiApiKey) {
    throw new Error(
      'OPENAI_API_KEY is missing. Copy .env.example to .env and set your key (OpenAI or OpenRouter-compatible).',
    )
  }
}
