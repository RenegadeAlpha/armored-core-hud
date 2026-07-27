import { Bot } from 'grammy'
import { config } from '../config.js'
import { runAgent } from '../agent/brain.js'

export function startTelegramBot() {
  if (!config.telegramBotToken) {
    console.log('[telegram] TELEGRAM_BOT_TOKEN not set — channel offline')
    return null
  }

  const bot = new Bot(config.telegramBotToken)
  const allow = new Set(config.telegramAllowedUserIds)

  bot.command('start', async (ctx) => {
    await ctx.reply(
      'ALLMIND uplink online.\nLow-signal text channel ready. Send a directive, or /help.',
    )
  })

  bot.command('help', async (ctx) => {
    await ctx.reply(
      [
        'ALLMIND · Telegram channel',
        '• Ask anything — same brain as the HUD',
        '• “Remember that I prefer…” stores durable memory',
        '• “Remind me to…” / “list tasks” for task tools',
        '• “Weather in …” / “search …” for live tools',
        '• Use this channel when data signal is poor',
      ].join('\n'),
    )
  })

  bot.on('message:text', async (ctx) => {
    const userId = ctx.from?.id
    if (allow.size > 0 && (!userId || !allow.has(userId))) {
      await ctx.reply('Access denied — pilot ID not on clearance list.')
      return
    }

    const text = ctx.message.text.trim()
    if (!text) return

    const channel = `telegram:${userId ?? 'unknown'}`
    const status = await ctx.reply('ALLMIND processing…')

    try {
      const reply = await runAgent({
        channel,
        userText: text,
        onEvent: async (event) => {
          if (event.type === 'tool') {
            try {
              await ctx.api.editMessageText(
                ctx.chat.id,
                status.message_id,
                `Tool › ${event.name}`,
              )
            } catch {
              /* ignore edit races */
            }
          }
        },
      })

      // Telegram message limit ~4096
      const chunks = chunkText(reply, 3500)
      await ctx.api.editMessageText(ctx.chat.id, status.message_id, chunks[0] ?? reply)
      for (const extra of chunks.slice(1)) {
        await ctx.reply(extra)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      await ctx.api.editMessageText(
        ctx.chat.id,
        status.message_id,
        `Uplink fault: ${msg}`,
      )
    }
  })

  bot.catch((err) => {
    console.error('[telegram] bot error', err)
  })

  bot.start({
    onStart: (info) => console.log(`[telegram] @${info.username} online`),
  })

  return bot
}

function chunkText(text: string, size: number): string[] {
  if (text.length <= size) return [text]
  const out: string[] = []
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size))
  return out
}
