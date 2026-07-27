import { createHash } from 'node:crypto'
import { Readable } from 'node:stream'
import { config, isTtsConfigured } from '../config.js'

const MAX_CACHE_ENTRIES = 32
const MAX_CACHE_CHARS = 800
const cache = new Map<string, Buffer>()

export function ttsReady() {
  return isTtsConfigured()
}

function cacheKey(text: string) {
  return createHash('sha256')
    .update(`${config.elevenLabsVoiceId}|${config.elevenLabsModel}|${text}`)
    .digest('hex')
}

function remember(key: string, buf: Buffer) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest) cache.delete(oldest)
  }
  cache.set(key, buf)
}

export async function synthesizeSpeech(text: string): Promise<Buffer> {
  const cleaned = text.trim()
  if (!cleaned) throw new Error('TTS text is empty')
  if (!isTtsConfigured()) {
    throw new Error('ElevenLabs TTS is not configured (ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID)')
  }

  const key = cacheKey(cleaned)
  const hit = cache.get(key)
  if (hit) return hit

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(config.elevenLabsVoiceId)}?output_format=mp3_44100_128`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': config.elevenLabsApiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: cleaned,
      model_id: config.elevenLabsModel,
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.75,
        style: 0.15,
        use_speaker_boost: true,
      },
    }),
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText)
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${detail.slice(0, 240)}`)
  }

  const buf = Buffer.from(await res.arrayBuffer())
  if (cleaned.length <= MAX_CACHE_CHARS) remember(key, buf)
  return buf
}

/** Stream audio from ElevenLabs; falls back to cached buffer stream when available. */
export async function streamSpeech(text: string): Promise<Readable> {
  const cleaned = text.trim()
  if (!cleaned) throw new Error('TTS text is empty')
  if (!isTtsConfigured()) {
    throw new Error('ElevenLabs TTS is not configured (ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID)')
  }

  const key = cacheKey(cleaned)
  const hit = cache.get(key)
  if (hit) return Readable.from(hit)

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(config.elevenLabsVoiceId)}/stream?output_format=mp3_44100_128`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': config.elevenLabsApiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: cleaned,
      model_id: config.elevenLabsModel,
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.75,
        style: 0.15,
        use_speaker_boost: true,
      },
    }),
  })

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => res.statusText)
    throw new Error(`ElevenLabs TTS stream failed (${res.status}): ${detail.slice(0, 240)}`)
  }

  // Buffer short phrases for cache while still streaming to the client
  if (cleaned.length <= MAX_CACHE_CHARS) {
    const buf = Buffer.from(await res.arrayBuffer())
    remember(key, buf)
    return Readable.from(buf)
  }

  return Readable.fromWeb(res.body as import('node:stream/web').ReadableStream)
}
