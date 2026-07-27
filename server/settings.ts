import fs from 'node:fs'
import path from 'node:path'
import { config } from './config.js'

export type LlmProviderId =
  | 'openai'
  | 'openrouter'
  | 'anthropic'
  | 'google'
  | 'groq'
  | 'custom'

export type AppSettings = {
  llmProvider: LlmProviderId
  openaiApiKey: string
  openaiBaseUrl: string
  openaiModel: string
  elevenLabsApiKey: string
  elevenLabsVoiceId: string
  elevenLabsModel: string
  telegramBotToken: string
  telegramAllowedUserIds: string
  telegramVoiceReplies: boolean
}

export const LLM_PROVIDERS: Record<
  LlmProviderId,
  { label: string; baseUrl: string; defaultModel: string; hint: string }
> = {
  openai: {
    label: 'OpenAI',
    baseUrl: '',
    defaultModel: 'gpt-4o-mini',
    hint: 'Official OpenAI API. Get a key at platform.openai.com',
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    hint: 'One key for Claude, GPT, Gemini, and more. openrouter.ai',
  },
  anthropic: {
    label: 'Anthropic (via OpenRouter-compatible URL)',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-sonnet-4',
    hint: 'ALLMIND uses the OpenAI-compatible tool loop. For Claude, use OpenRouter or another compatible gateway with your key.',
  },
  google: {
    label: 'Google Gemini (OpenAI-compatible)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    defaultModel: 'gemini-2.0-flash',
    hint: 'Uses Google’s OpenAI-compatible endpoint. Key from aistudio.google.com',
  },
  groq: {
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    hint: 'Fast OpenAI-compatible inference. console.groq.com',
  },
  custom: {
    label: 'Custom OpenAI-compatible',
    baseUrl: '',
    defaultModel: 'gpt-4o-mini',
    hint: 'Any OpenAI-compatible base URL (Together, Fireworks, local gateways, etc.)',
  },
}

function settingsPath() {
  return path.join(config.dataDir, 'settings.json')
}

function fromEnv(): AppSettings {
  return {
    llmProvider: 'openai',
    openaiApiKey: config.openaiApiKey,
    openaiBaseUrl: config.openaiBaseUrl ?? '',
    openaiModel: config.openaiModel,
    elevenLabsApiKey: config.elevenLabsApiKey,
    elevenLabsVoiceId: config.elevenLabsVoiceId,
    elevenLabsModel: config.elevenLabsModel,
    telegramBotToken: config.telegramBotToken,
    telegramAllowedUserIds: config.telegramAllowedUserIds.join(','),
    telegramVoiceReplies: config.telegramVoiceReplies,
  }
}

export function loadSettings(): AppSettings {
  const base = fromEnv()
  try {
    const raw = fs.readFileSync(settingsPath(), 'utf8')
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    return { ...base, ...parsed }
  } catch {
    return base
  }
}

export function saveSettings(partial: Partial<AppSettings>): AppSettings {
  const current = loadSettings()
  const next: AppSettings = { ...current }

  for (const [key, value] of Object.entries(partial) as [keyof AppSettings, AppSettings[keyof AppSettings]][]) {
    if (value === undefined) continue
    // Keep existing secret when client sends blank / masked placeholder
    if (
      typeof value === 'string' &&
      (value === '' || value.includes('…') || value.includes('...')) &&
      (key === 'openaiApiKey' || key === 'elevenLabsApiKey' || key === 'telegramBotToken')
    ) {
      continue
    }
    ;(next as Record<string, unknown>)[key] = value
  }

  fs.mkdirSync(config.dataDir, { recursive: true })
  fs.writeFileSync(settingsPath(), JSON.stringify(next, null, 2), 'utf8')
  applySettingsToConfig(next)
  return next
}

export function applySettingsToConfig(settings: AppSettings = loadSettings()) {
  const provider = LLM_PROVIDERS[settings.llmProvider] ?? LLM_PROVIDERS.openai
  config.openaiApiKey = settings.openaiApiKey
  config.openaiModel = settings.openaiModel || provider.defaultModel
  const base =
    settings.llmProvider === 'custom' || settings.llmProvider === 'openai'
      ? settings.openaiBaseUrl
      : settings.openaiBaseUrl || provider.baseUrl
  config.openaiBaseUrl = base || undefined
  config.elevenLabsApiKey = settings.elevenLabsApiKey
  config.elevenLabsVoiceId = settings.elevenLabsVoiceId || 'pNInz6obpgDQGcFmaJgB'
  config.elevenLabsModel = settings.elevenLabsModel || 'eleven_flash_v2_5'
  config.telegramBotToken = settings.telegramBotToken
  config.telegramAllowedUserIds = settings.telegramAllowedUserIds
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => !Number.isNaN(n))
  config.telegramVoiceReplies = Boolean(settings.telegramVoiceReplies)
}

function maskSecret(value: string) {
  if (!value) return ''
  if (value.length <= 8) return '••••••••'
  return `${value.slice(0, 3)}…${value.slice(-4)}`
}

export function publicSettings() {
  const s = loadSettings()
  const provider = LLM_PROVIDERS[s.llmProvider] ?? LLM_PROVIDERS.openai
  return {
    llmProvider: s.llmProvider,
    openaiApiKeySet: Boolean(s.openaiApiKey),
    openaiApiKeyMasked: maskSecret(s.openaiApiKey),
    openaiBaseUrl: s.openaiBaseUrl || provider.baseUrl,
    openaiModel: s.openaiModel,
    elevenLabsApiKeySet: Boolean(s.elevenLabsApiKey),
    elevenLabsApiKeyMasked: maskSecret(s.elevenLabsApiKey),
    elevenLabsVoiceId: s.elevenLabsVoiceId,
    elevenLabsModel: s.elevenLabsModel,
    telegramBotTokenSet: Boolean(s.telegramBotToken),
    telegramBotTokenMasked: maskSecret(s.telegramBotToken),
    telegramAllowedUserIds: s.telegramAllowedUserIds,
    telegramVoiceReplies: s.telegramVoiceReplies,
    providers: Object.entries(LLM_PROVIDERS).map(([id, meta]) => ({
      id,
      label: meta.label,
      baseUrl: meta.baseUrl,
      defaultModel: meta.defaultModel,
      hint: meta.hint,
    })),
    status: {
      llm: Boolean(s.openaiApiKey),
      tts: Boolean(s.elevenLabsApiKey && s.elevenLabsVoiceId),
      telegram: Boolean(s.telegramBotToken),
    },
  }
}

// Apply saved overrides on module load
applySettingsToConfig()
