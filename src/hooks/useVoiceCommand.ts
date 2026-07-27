import { useCallback, useEffect, useRef, useState } from 'react'

type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

const API_BASE = import.meta.env.VITE_ALLMIND_API ?? ''

let ttsAvailable: boolean | null = null
let activeAudio: HTMLAudioElement | null = null
let activeObjectUrl: string | null = null

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

function stopNeuralPlayback() {
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.src = ''
    activeAudio = null
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl)
    activeObjectUrl = null
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
}

function speakBrowserFallback(text: string) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const utter = new SpeechSynthesisUtterance(text)
  utter.rate = 0.95
  utter.pitch = 0.75
  utter.volume = 0.85
  const voices = window.speechSynthesis.getVoices()
  const preferred =
    voices.find((v) => /en(-|_)GB/i.test(v.lang) && /male|daniel|google uk/i.test(v.name)) ??
    voices.find((v) => /en/i.test(v.lang))
  if (preferred) utter.voice = preferred
  window.speechSynthesis.speak(utter)
}

async function refreshTtsAvailability() {
  try {
    const res = await fetch(`${API_BASE}/api/health`)
    const data = (await res.json()) as { tts?: boolean }
    ttsAvailable = Boolean(data.tts)
  } catch {
    ttsAvailable = false
  }
  return ttsAvailable
}

export async function refreshAllmindVoiceLink() {
  return refreshTtsAvailability()
}

export function useVoiceCommand(onTranscript: (text: string) => void) {
  const [supported, setSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recRef = useRef<SpeechRecognitionLike | null>(null)
  const onTranscriptRef = useRef(onTranscript)
  onTranscriptRef.current = onTranscript

  useEffect(() => {
    setSupported(Boolean(getRecognitionCtor()))
    void refreshTtsAvailability()
  }, [])

  const stop = useCallback(() => {
    recRef.current?.stop()
    setListening(false)
  }, [])

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor()
    if (!Ctor) {
      setError('Voice uplink unavailable in this browser')
      return
    }

    setError(null)
    recRef.current?.abort()

    const rec = new Ctor()
    rec.continuous = false
    rec.interimResults = false
    rec.lang = 'en-US'

    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (transcript) onTranscriptRef.current(transcript)
    }

    rec.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setError(`Voice link fault: ${event.error}`)
      }
      setListening(false)
    }

    rec.onend = () => setListening(false)

    recRef.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      setError('Could not open microphone channel')
      setListening(false)
    }
  }, [])

  const toggle = useCallback(() => {
    if (listening) stop()
    else start()
  }, [listening, start, stop])

  useEffect(() => () => recRef.current?.abort(), [])

  return { supported, listening, error, start, stop, toggle }
}

/** Speak with ElevenLabs neural voice via /api/tts; falls back to Web Speech. */
export async function speakAllmind(text: string) {
  const cleaned = text.trim()
  if (!cleaned) return

  stopNeuralPlayback()

  if (ttsAvailable === null) {
    await refreshTtsAvailability()
  }

  if (!ttsAvailable) {
    speakBrowserFallback(cleaned)
    return
  }

  try {
    const res = await fetch(`${API_BASE}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleaned }),
    })

    if (!res.ok) {
      ttsAvailable = false
      speakBrowserFallback(cleaned)
      return
    }

    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    activeObjectUrl = url
    const audio = new Audio(url)
    activeAudio = audio
    audio.onended = () => stopNeuralPlayback()
    audio.onerror = () => {
      stopNeuralPlayback()
      speakBrowserFallback(cleaned)
    }
    await audio.play()
  } catch {
    ttsAvailable = false
    speakBrowserFallback(cleaned)
  }
}
