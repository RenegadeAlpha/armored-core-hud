import type OpenAI from 'openai'
import {
  addMemory,
  addTask,
  completeTask,
  listMemories,
  listTasks,
  searchMemories,
} from '../db.js'

export type ToolResult = { ok: boolean; summary: string; data?: unknown }

type ToolDef = {
  definition: OpenAI.Chat.Completions.ChatCompletionTool
  execute: (args: Record<string, unknown>) => Promise<ToolResult> | ToolResult
}

async function webSearch(query: string): Promise<ToolResult> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ALLMIND/1.0 (Armored Core HUD assistant)' },
    })
    if (!res.ok) return { ok: false, summary: `Search failed (${res.status})` }
    const data = (await res.json()) as {
      AbstractText?: string
      AbstractURL?: string
      Heading?: string
      RelatedTopics?: Array<{ Text?: string; FirstURL?: string } | { Topics?: Array<{ Text?: string }> }>
      Answer?: string
    }

    const related: string[] = []
    for (const item of data.RelatedTopics ?? []) {
      if ('Text' in item && item.Text) related.push(item.Text)
      if ('Topics' in item && item.Topics) {
        for (const t of item.Topics.slice(0, 3)) {
          if (t.Text) related.push(t.Text)
        }
      }
      if (related.length >= 5) break
    }

    const payload = {
      heading: data.Heading || null,
      abstract: data.AbstractText || null,
      url: data.AbstractURL || null,
      answer: data.Answer || null,
      related,
    }

    if (!payload.abstract && !payload.answer && related.length === 0) {
      return {
        ok: true,
        summary: `No Instant Answer for “${query}”. Suggest the pilot refine the query or check a live source.`,
        data: payload,
      }
    }

    return { ok: true, summary: `Search results for “${query}”`, data: payload }
  } catch (err) {
    return { ok: false, summary: `Search error: ${err instanceof Error ? err.message : String(err)}` }
  }
}

async function weather(location: string): Promise<ToolResult> {
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1`,
    )
    const geo = (await geoRes.json()) as {
      results?: Array<{ name: string; latitude: number; longitude: number; country?: string }>
    }
    const place = geo.results?.[0]
    if (!place) return { ok: false, summary: `Could not geocode “${location}”` }

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`,
    )
    const wx = (await wxRes.json()) as { current?: Record<string, number | string> }
    return {
      ok: true,
      summary: `Weather for ${place.name}${place.country ? `, ${place.country}` : ''}`,
      data: { place, current: wx.current },
    }
  } catch (err) {
    return { ok: false, summary: `Weather error: ${err instanceof Error ? err.message : String(err)}` }
  }
}

export const tools: ToolDef[] = [
  {
    definition: {
      type: 'function',
      function: {
        name: 'get_current_time',
        description: 'Get the current date and time in ISO and local formats.',
        parameters: {
          type: 'object',
          properties: {
            timezone: {
              type: 'string',
              description: 'Optional IANA timezone, e.g. America/New_York',
            },
          },
        },
      },
    },
    execute: (args) => {
      const tz = typeof args.timezone === 'string' ? args.timezone : undefined
      const now = new Date()
      const local = tz
        ? now.toLocaleString('en-GB', { timeZone: tz, hour12: false })
        : now.toLocaleString('en-GB', { hour12: false })
      return {
        ok: true,
        summary: `Current time${tz ? ` (${tz})` : ''}: ${local}`,
        data: { iso: now.toISOString(), local, timezone: tz ?? 'host' },
      }
    },
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'web_search',
        description: 'Search the public web for current information via DuckDuckGo Instant Answer.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' },
          },
          required: ['query'],
        },
      },
    },
    execute: async (args) => webSearch(String(args.query ?? '')),
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'get_weather',
        description: 'Get current weather for a city or place name.',
        parameters: {
          type: 'object',
          properties: {
            location: { type: 'string' },
          },
          required: ['location'],
        },
      },
    },
    execute: async (args) => weather(String(args.location ?? '')),
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'remember_fact',
        description: 'Store a durable fact or preference about the pilot for future sessions.',
        parameters: {
          type: 'object',
          properties: {
            fact: { type: 'string' },
            kind: {
              type: 'string',
              description: 'Category such as preference, identity, project, contact',
            },
          },
          required: ['fact'],
        },
      },
    },
    execute: (args) => {
      const row = addMemory(String(args.kind ?? 'fact'), String(args.fact ?? ''))
      return { ok: true, summary: `Stored memory #${row.id}`, data: row }
    },
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'recall_memories',
        description: 'Search stored memories about the pilot.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' },
          },
          required: ['query'],
        },
      },
    },
    execute: (args) => {
      const q = String(args.query ?? '')
      const rows = q ? searchMemories(q) : listMemories()
      return { ok: true, summary: `Found ${rows.length} memories`, data: rows }
    },
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'create_task',
        description: 'Create a task or reminder for the pilot.',
        parameters: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            due_at: {
              type: 'string',
              description: 'Optional ISO-8601 due datetime',
            },
          },
          required: ['title'],
        },
      },
    },
    execute: (args) => {
      const row = addTask(String(args.title ?? ''), typeof args.due_at === 'string' ? args.due_at : null)
      return { ok: true, summary: `Task #${row.id} created`, data: row }
    },
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'list_tasks',
        description: 'List pilot tasks.',
        parameters: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['open', 'done', 'all'] },
          },
        },
      },
    },
    execute: (args) => {
      const status = (args.status as 'open' | 'done' | 'all') || 'open'
      const rows = listTasks(status)
      return { ok: true, summary: `${rows.length} ${status} tasks`, data: rows }
    },
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'complete_task',
        description: 'Mark a task as done by id.',
        parameters: {
          type: 'object',
          properties: {
            id: { type: 'number' },
          },
          required: ['id'],
        },
      },
    },
    execute: (args) => {
      const row = completeTask(Number(args.id))
      if (!row) return { ok: false, summary: `Task #${args.id} not found` }
      return { ok: true, summary: `Task #${row.id} completed`, data: row }
    },
  },
]

export const toolDefinitions = tools.map((t) => t.definition)

export async function runTool(name: string, argsJson: string): Promise<ToolResult> {
  const tool = tools.find((t) => t.definition.type === 'function' && t.definition.function.name === name)
  if (!tool) return { ok: false, summary: `Unknown tool: ${name}` }
  let args: Record<string, unknown> = {}
  try {
    args = argsJson ? (JSON.parse(argsJson) as Record<string, unknown>) : {}
  } catch {
    return { ok: false, summary: `Invalid JSON arguments for ${name}` }
  }
  return tool.execute(args)
}
