import 'dotenv/config'

function env(name: string, fallback = '') {
  return process.env[name]?.trim() || fallback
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
  dataDir: env('DATA_DIR', './data'),
}

export function assertLlmConfigured() {
  if (!config.openaiApiKey) {
    throw new Error(
      'OPENAI_API_KEY is missing. Copy .env.example to .env and set your key (OpenAI or OpenRouter-compatible).',
    )
  }
}
