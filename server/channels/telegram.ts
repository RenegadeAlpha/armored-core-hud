import { Bot, InputFile } from 'grammy'
import { config } from '../config.js'
import { runAgent } from '../agent/brain.js'
import { synthesizeSpeech, ttsReady } from '../tts/elevenlabs.js'

export function startTelegramBot() {
  if (!config.telegramBotToken) {
    console.log('[telegram] TELEGRAM_BOT_TOKEN not set — channel offline')
    return null
  }

  const bot = new Bot(config.telegramBotToken)
  const allow = new Set(config.telegramAllowedUserIds)
  const voiceEnabled = () => config.telegramVoiceReplies && ttsReady()

  bot.command('start', async (ctx) => {
    await ctx.reply(
      [
        'ALLMIND uplink online.',
        'Low-signal text channel ready. Send a directive, or /help.',
        voiceEnabled() ? 'Neural voice notes enabled.' : 'Text-only (configure ELEVENLABS_* for voice).',
      ].join('\n'),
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
        voiceEnabled()
          ? '• Replies include an ALLMIND voice note after the text'
          : '• Voice notes off — set ELEVENLABS_API_KEY to enable',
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

      // Text first so low-signal pilots can still read the answer
      const chunks = chunkText(reply, 3500)
      await ctx.api.editMessageText(ctx.chat.id, status.message_id, chunks[0] ?? reply)
      for (const extra of chunks.slice(1)) {
        await ctx.reply(extra)
      }

      if (voiceEnabled()) {
        try {
          const audio = await synthesizeSpeech(reply.slice(0, 2500))
          await ctx.replyWithVoice(new InputFile(audio, 'allmind.mp3'), {
            caption: 'ALLMIND · neural voice',
          })
        } catch (voiceErr) {
          console.error('[telegram] voice note failed', voiceErr)
        }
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
    onStart: (info) =>
      console.log(
        `[telegram] @${info.username} online${voiceEnabled() ? ' · voice notes on' : ''}`,
      ),
  })

  return bot
}

function chunkText(text: string, size: number): string[] {
  if (text.length <= size) return [text]
  const out: string[] = []
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size))
  return out
}
