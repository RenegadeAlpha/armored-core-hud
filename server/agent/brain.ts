import OpenAI from 'openai'
import { assertLlmConfigured, config } from '../config.js'
import { listMemories, recentMessages, saveMessage } from '../db.js'
import { SYSTEM_PROMPT } from './systemPrompt.js'
import { runTool, toolDefinitions } from './tools.js'

export type AgentEvent =
  | { type: 'status'; text: string }
  | { type: 'tool'; name: string; args: string }
  | { type: 'tool_result'; name: string; summary: string }
  | { type: 'token'; text: string }
  | { type: 'done'; text: string }
  | { type: 'error'; text: string }

function client() {
  assertLlmConfigured()
  return new OpenAI({
    apiKey: config.openaiApiKey,
    baseURL: config.openaiBaseUrl,
  })
}

function memoryPreamble(): string {
  const facts = listMemories(12)
  if (!facts.length) return 'No durable memories stored yet.'
  return facts.map((m) => `- [${m.kind}] ${m.content}`).join('\n')
}

export async function runAgent(opts: {
  channel: string
  userText: string
  onEvent?: (event: AgentEvent) => void
}): Promise<string> {
  const { channel, userText, onEvent } = opts
  const emit = (event: AgentEvent) => onEvent?.(event)

  saveMessage(channel, 'user', userText)

  const history = recentMessages(channel, 14)
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `${SYSTEM_PROMPT}\n\nKnown pilot memories:\n${memoryPreamble()}`,
    },
    ...history.map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    })),
  ]

  // Avoid duplicating the just-saved user message if history already includes it
  const last = messages[messages.length - 1]
  if (!(last && last.role === 'user' && last.content === userText)) {
    messages.push({ role: 'user', content: userText })
  }

  const openai = client()
  let finalText = ''

  for (let turn = 0; turn < 8; turn += 1) {
    emit({ type: 'status', text: turn === 0 ? 'Neural mesh engaged…' : 'Processing tool returns…' })

    const completion = await openai.chat.completions.create({
      model: config.openaiModel,
      messages,
      tools: toolDefinitions,
      tool_choice: 'auto',
      temperature: 0.6,
    })

    const choice = completion.choices[0]?.message
    if (!choice) {
      emit({ type: 'error', text: 'Empty model response' })
      throw new Error('Empty model response')
    }

    messages.push(choice)

    const toolCalls = choice.tool_calls ?? []
    if (toolCalls.length === 0) {
      finalText = choice.content?.trim() || 'Acknowledged.'
      break
    }

    for (const call of toolCalls) {
      if (call.type !== 'function') continue
      const name = call.function.name
      const args = call.function.arguments || '{}'
      emit({ type: 'tool', name, args })
      const result = await runTool(name, args)
      emit({ type: 'tool_result', name, summary: result.summary })
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result),
      })
    }
  }

  if (!finalText) {
    finalText = 'Tool loop exhausted without a final reply. Stand by for retry.'
  }

  saveMessage(channel, 'assistant', finalText)
  emit({ type: 'token', text: finalText })
  emit({ type: 'done', text: finalText })
  return finalText
}
