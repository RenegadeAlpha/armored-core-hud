import { useCallback, useState } from 'react'

export type AgentStreamEvent =
  | { type: 'status'; text: string }
  | { type: 'tool'; name: string; args: string }
  | { type: 'tool_result'; name: string; summary: string }
  | { type: 'token'; text: string }
  | { type: 'done'; text: string }
  | { type: 'error'; text: string }

const API_BASE = import.meta.env.VITE_ALLMIND_API ?? ''

export function useAllmindAgent() {
  const [busy, setBusy] = useState(false)
  const [online, setOnline] = useState<boolean | null>(null)

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/health`)
      const data = (await res.json()) as { ok?: boolean; llm?: boolean }
      setOnline(Boolean(data.ok && data.llm))
      return data
    } catch {
      setOnline(false)
      return null
    }
  }, [])

  const ask = useCallback(
    async (
      message: string,
      onEvent?: (event: AgentStreamEvent) => void,
    ): Promise<string> => {
      setBusy(true)
      try {
        const res = await fetch(`${API_BASE}/api/chat?stream=1`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({ message, channel: 'hud:raven' }),
        })

        if (!res.ok || !res.body) {
          const err = await res.json().catch(() => ({ error: res.statusText }))
          throw new Error((err as { error?: string }).error || `HTTP ${res.status}`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let finalText = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const parts = buffer.split('\n\n')
          buffer = parts.pop() ?? ''
          for (const part of parts) {
            const line = part
              .split('\n')
              .map((l) => l.trim())
              .find((l) => l.startsWith('data:'))
            if (!line) continue
            const json = line.slice(5).trim()
            try {
              const event = JSON.parse(json) as AgentStreamEvent
              onEvent?.(event)
              if (event.type === 'done' || event.type === 'token') finalText = event.text
              if (event.type === 'error') throw new Error(event.text)
            } catch (e) {
              if (e instanceof SyntaxError) continue
              throw e
            }
          }
        }

        return finalText || 'No reply from ALLMIND.'
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  return { ask, busy, online, checkHealth }
}
